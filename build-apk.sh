#!/bin/bash
# Version: 1.6 (Fixed nested heredocs and Docker isolation)
set -e

echo "========================================"
echo "  TestDPI Docker Build Automation"
echo "========================================"

# 1. Create Dockerfile
cat << 'DOCKERFILE_EOF' > Dockerfile.build
FROM ubuntu:24.04

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y \
    openjdk-21-jdk wget unzip git curl build-essential make imagemagick librsvg2-bin \
    && rm -rf /var/lib/apt/lists/*

# Install Node.js 20
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs

# Install Go 1.23
RUN wget https://go.dev/dl/go1.23.1.linux-amd64.tar.gz \
    && tar -C /usr/local -xzf go1.23.1.linux-amd64.tar.gz \
    && rm go1.23.1.linux-amd64.tar.gz
ENV PATH="/usr/local/go/bin:${PATH}"

# Install Android SDK & NDK
ENV ANDROID_HOME="/opt/android-sdk"
ENV PATH="${PATH}:${ANDROID_HOME}/cmdline-tools/latest/bin:${ANDROID_HOME}/platform-tools"
RUN mkdir -p ${ANDROID_HOME}/cmdline-tools \
    && wget https://dl.google.com/android/repository/commandlinetools-linux-10406996_latest.zip -O cmdline-tools.zip \
    && unzip cmdline-tools.zip -d ${ANDROID_HOME}/cmdline-tools \
    && mv ${ANDROID_HOME}/cmdline-tools/cmdline-tools ${ANDROID_HOME}/cmdline-tools/latest \
    && rm cmdline-tools.zip

RUN yes | sdkmanager --licenses \
    && sdkmanager "platform-tools" "platforms;android-34" "build-tools;34.0.0" "ndk;26.1.10909125"

ENV NDK_HOME="${ANDROID_HOME}/ndk/26.1.10909125"

WORKDIR /app
COPY build-inside.sh /build-inside.sh
RUN chmod +x /build-inside.sh
CMD ["/build-inside.sh"]
DOCKERFILE_EOF

# 2. Create the script that runs inside Docker
cat << 'INSIDE_EOF' > build-inside.sh
#!/bin/bash
set -e

echo "-> Starting build process INSIDE Docker..."

# --- 1. BACKUP ---
echo "-> Backing up custom Android files..."
mkdir -p /tmp/android_backup/app/src/main
if [ -d "android/app/src/main" ]; then
    cp -a android/app/src/main/* /tmp/android_backup/app/src/main/
fi
mkdir -p /tmp/android_backup/app/src/main/jniLibs/{arm64-v8a,armeabi-v7a,x86_64,x86}

# --- 2. BUILD NATIVE ---
TOOLCHAIN=$NDK_HOME/toolchains/llvm/prebuilt/linux-x86_64/bin
API=24

echo "-> Building spoofdpi..."
wget -q https://github.com/xvzc/spoofdpi/archive/refs/tags/v1.3.1.zip -O spoofdpi.zip
unzip -q spoofdpi.zip
cd spoofdpi-1.3.1

echo "-> Patching spoofdpi for Android VPN..."
node -e "
const fs = require('fs');

// 1. Bypass GetDefaultInterfaceAndGateway
let mainGo = fs.readFileSync('cmd/spoofdpi/main.go', 'utf8');
mainGo = mainGo.replace(/defaultIface, defaultGateway, err := netutil\.GetDefaultInterfaceAndGateway\(\)/, 'defaultIface, defaultGateway, err := \"\", \"\", error(nil)');
fs.writeFileSync('cmd/spoofdpi/main.go', mainGo);

// 2. Disable pcap completely (requires root on Android)
let configGo = fs.readFileSync('internal/config/config.go', 'utf8');
configGo = configGo.replace(/func \(c \*Config\) ShouldEnablePcap\(\) bool \{[\s\S]*?\n\}/, 'func (c *Config) ShouldEnablePcap() bool {\n\treturn false\n}');
fs.writeFileSync('internal/config/config.go', configGo);

// 3. Patch tun server to use TUN_FD
let serverGo = fs.readFileSync('internal/server/tun/server.go', 'utf8');
serverGo = serverGo.replace(/\*water\.Interface/g, 'io.ReadWriteCloser');
serverGo = serverGo.replace(/s\.tunDevice, err = newTunDevice\(\)/, 'fdStr := os.Getenv(\"TUN_FD\"); if fdStr != \"\" { fd, _ := strconv.Atoi(fdStr); s.tunDevice = os.NewFile(uintptr(fd), \"tun\") } else { s.tunDevice, err = newTunDevice() }');
serverGo = serverGo.replace(/s\.tunDevice\.Name\(\)/g, '\"tun\"');
serverGo = serverGo.replace(/func \(s \*TunServer\) SetNetworkConfig\(\) \(func\(\) error, error\) \{/, 'func (s *TunServer) SetNetworkConfig() (func() error, error) {\n\tif os.Getenv(\"TUN_FD\") != \"\" { return func() error { return nil }, nil }');
fs.writeFileSync('internal/server/tun/server.go', serverGo);
"

export CGO_ENABLED=1
# Build from ./cmd/spoofdpi where the main.go is located
CC=$TOOLCHAIN/aarch64-linux-android$API-clang GOOS=android GOARCH=arm64 go build -trimpath -ldflags="-s -w" -o /tmp/android_backup/app/src/main/jniLibs/arm64-v8a/libspoofdpi.so ./cmd/spoofdpi
CC=$TOOLCHAIN/armv7a-linux-androideabi$API-clang GOOS=android GOARCH=arm GOARM=7 go build -trimpath -ldflags="-s -w" -o /tmp/android_backup/app/src/main/jniLibs/armeabi-v7a/libspoofdpi.so ./cmd/spoofdpi
CC=$TOOLCHAIN/x86_64-linux-android$API-clang GOOS=android GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o /tmp/android_backup/app/src/main/jniLibs/x86_64/libspoofdpi.so ./cmd/spoofdpi
CC=$TOOLCHAIN/i686-linux-android$API-clang GOOS=android GOARCH=386 go build -trimpath -ldflags="-s -w" -o /tmp/android_backup/app/src/main/jniLibs/x86/libspoofdpi.so ./cmd/spoofdpi
cd ..

# --- 3. BUILD WEB ---
echo "-> Building React app..."
npm install
npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build

# --- 4. CAPACITOR ---
echo "-> Regenerating Android project..."
rm -rf android capacitor.config.json
npx -y cap init TestDPI com.testdpi --web-dir dist
npx -y cap add android

echo "-> Restoring custom files..."
# Remove default Java MainActivity
rm -rf android/app/src/main/java
# Remove default resources that often cause duplicate conflicts
rm -f android/app/src/main/res/values/colors.xml
rm -f android/app/src/main/res/values/ic_launcher_background.xml
rm -rf android/app/src/main/res/mipmap-*
# Copy everything from backup (jniLibs, kotlin, manifest, resources)
cp -a /tmp/android_backup/app/src/main/* android/app/src/main/

echo "-> Generating Android icon resources from public/icon.svg..."

# --- Generate ic_launcher_foreground.xml (Vector Drawable for Android 8+) ---
node << 'NODE_ICON_EOF'
const fs = require("fs");
const svg = fs.readFileSync("public/icon.svg", "utf8");

// Extract viewBox
const vbMatch = svg.match(/viewBox="([^"]+)"/);
const vbParts = vbMatch[1].split(/\s+/).map(Number);
const vbW = vbParts[2];
const vbH = vbParts[3];

// Extract root stroke/linecap/linejoin (inherited by children)
const rootStroke = svg.match(/stroke="([^"]+)"/)?.[1] || "#000000";
const rootStrokeWidth = svg.match(/stroke-width="([^"]+)"/)?.[1] || "1";
const rootLinecap = svg.match(/stroke-linecap="([^"]+)"/)?.[1] || "butt";
const rootLinejoin = svg.match(/stroke-linejoin="([^"]+)"/)?.[1] || "miter";

// Parse <g transform="translate(tx,ty) scale(s)">
const gMatch = svg.match(/<g\s+transform="translate\(([^)]+)\)\s+scale\(([^)]+)\)"/);
const gTranslate = gMatch ? gMatch[1].split(",").map(s => parseFloat(s.trim())) : [0, 0];
const gScale = gMatch ? parseFloat(gMatch[2].trim()) : 1;
const [tx, ty] = gTranslate;

// Convert rect to path data
function rectToPath(x, y, w, h, rx) {
    if (rx === undefined || rx === 0) {
        return `M${x},${y} h${w} v${h} h${-w} Z`;
    }
    const hw = w - 2 * rx;
    const hh = h - 2 * rx;
    return `M${x + rx},${y} h${hw} a${rx},${rx} 0 0,1 ${rx},${rx} v${hh} a${rx},${rx} 0 0,1 -${rx},${rx} h${-hw} a${rx},${rx} 0 0,1 -${rx},-${rx} v${-hh} a${rx},${rx} 0 0,1 ${rx},-${rx} Z`;
}

// Parse elements inside <g>
let paths = [];
const gContent = svg.match(/<g[^>]*>([\s\S]*?)<\/g>/)?.[1] || "";

gContent.match(/<(rect|path)[^>]*\/?>/g)?.forEach(tag => {
    // Skip background rect
    if (tag.includes('fill="#09090b"') || tag.includes('fill="#0f172a"')) return;

    if (tag.startsWith("<rect")) {
        const x = parseFloat(tag.match(/x="([^"]+)"/)?.[1] || 0);
        const y = parseFloat(tag.match(/y="([^"]+)"/)?.[1] || 0);
        const w = parseFloat(tag.match(/width="([^"]+)"/)?.[1] || 0);
        const h = parseFloat(tag.match(/height="([^"]+)"/)?.[1] || 0);
        const rx = parseFloat(tag.match(/rx="([^"]+)"/)?.[1] || 0);
        const fill = tag.match(/fill="([^"]+)"/)?.[1];
        const fillOpacity = parseFloat(tag.match(/fill-opacity="([^"]+)"/)?.[1] || 1);

        let fillColor = fill || rootStroke;
        if (fill && fillOpacity < 1) {
            const r = parseInt(fill.slice(1, 3), 16);
            const g = parseInt(fill.slice(3, 5), 16);
            const b = parseInt(fill.slice(5, 7), 16);
            const a = Math.round(fillOpacity * 255);
            fillColor = `#${a.toString(16).padStart(2, "0")}${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
        }

        const d = rectToPath(x, y, w, h, rx);
        paths.push({ d, fill: fillColor, hasFill: true, hasStroke: false });
    } else if (tag.startsWith("<path")) {
        const d = tag.match(/d="([^"]+)"/)?.[1];
        if (d) {
            paths.push({ d, fill: null, hasFill: false, hasStroke: true });
        }
    }
});

// Generate Vector XML
const pathsXml = paths.map(p => {
    let attrs = `android:pathData="${p.d}"`;
    if (p.hasFill) attrs += `\n            android:fillColor="${p.fill}"`;
    if (p.hasStroke) attrs += `\n            android:strokeColor="${rootStroke}"\n            android:strokeWidth="${rootStrokeWidth}"\n            android:strokeLineCap="${rootLinecap}"\n            android:strokeLineJoin="${rootLinejoin}"`;
    return `        <path\n            ${attrs} />`;
}).join("\n");

const groupXml = `    <group
        android:scaleX="${gScale}"
        android:scaleY="${gScale}"
        android:translateX="${tx}"
        android:translateY="${ty}">
${pathsXml}
    </group>`;

const vectorXml = `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="${vbW}"
    android:viewportHeight="${vbH}">
${groupXml}
</vector>
`;

fs.writeFileSync("android/app/src/main/res/drawable/ic_launcher_foreground.xml", vectorXml);
console.log("  -> ic_launcher_foreground.xml generated");
NODE_ICON_EOF

# --- Generate legacy PNG icons (Android 7 and below) ---
for size in "48:mdpi" "72:hdpi" "96:xhdpi" "144:xxhdpi" "192:xxxhdpi"; do
    RES=${size%%:*}
    DIR=${size##*:}
    mkdir -p android/app/src/main/res/mipmap-$DIR
    # Square icon
    rsvg-convert -w "$RES" -h "$RES" public/icon.svg -o android/app/src/main/res/mipmap-$DIR/ic_launcher.png
    # Round icon (replace square bg with circle)
    sed 's/<rect width="24" height="24" fill="#09090b" stroke="none" \/>/<circle cx="12" cy="12" r="12" fill="#09090b" \/>/' public/icon.svg | \
        rsvg-convert -w "$RES" -h "$RES" -o android/app/src/main/res/mipmap-$DIR/ic_launcher_round.png
done

# Duplicate XML for roundIcon on Android 8+
cp android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml

npx -y cap sync android

# --- 5. GRADLE CONFIG ---
echo "-> Configuring build.gradle..."

# Add Maven Central and Google repositories explicitly if missing
sed -i 's/repositories {/repositories {\n        google()\n        mavenCentral()/' android/build.gradle

# Add Kotlin Gradle Plugin to root build.gradle
sed -i '0,/dependencies {/s//dependencies {\n        classpath "org.jetbrains.kotlin:kotlin-gradle-plugin:1.9.24"/' android/build.gradle

# Add Kotlin plugin to the very beginning of build.gradle
echo "apply plugin: 'kotlin-android'" > android/app/build.gradle.tmp
cat android/app/build.gradle >> android/app/build.gradle.tmp
mv android/app/build.gradle.tmp android/app/build.gradle

# Force specific Kotlin version for all dependencies
cat >> android/app/build.gradle << 'GRADLE_EOF'
android {
    sourceSets {
        main.java.srcDirs += 'src/main/kotlin'
        main.kotlin.srcDirs += 'src/main/kotlin'
    }
    externalNativeBuild {
        cmake {
            path "src/main/cpp/CMakeLists.txt"
        }
    }
}
dependencies {
    implementation "org.jetbrains.kotlin:kotlin-stdlib:1.9.24"
    implementation "org.jetbrains.kotlin:kotlin-reflect:1.9.24"
}
configurations.all {
    resolutionStrategy.eachDependency { DependencyResolveDetails details ->
        if (details.requested.group == 'org.jetbrains.kotlin') {
            details.useVersion "1.9.24"
        }
    }
}
GRADLE_EOF

# --- 6. BUILD APK ---
echo "-> Building Android APK..."
cd android
chmod +x gradlew
./gradlew assembleDebug

cd ..
mkdir -p output
cp android/app/build/outputs/apk/debug/app-debug.apk output/TestDPI.apk
echo "========================================"
echo "  SUCCESS! APK: output/TestDPI.apk"
echo "========================================"
INSIDE_EOF

chmod +x build-inside.sh

# 3. Build Docker image and run
echo "-> Building Docker image..."
docker build -t testdpi-builder -f Dockerfile.build .

echo "-> Running build container..."
docker run --rm -v "$(pwd):/app" testdpi-builder

echo "-> Cleaning up..."
rm -f Dockerfile.build build-inside.sh
echo "Done!"