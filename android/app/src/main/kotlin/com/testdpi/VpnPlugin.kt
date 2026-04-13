package com.testdpi

import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.util.Base64
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "VpnPlugin")
class VpnPlugin : Plugin() {

    @PluginMethod
    fun getStatus(call: PluginCall) {
        val ret = JSObject()
        ret.put("isRunning", TestDpiVpnService.isRunning)
        call.resolve(ret)
    }

    @PluginMethod
    fun getLogs(call: PluginCall) {
        val logsArray = JSArray()
        for (log in TestDpiVpnService.logBuffer) {
            val logObj = JSObject()
            logObj.put("timestamp", log["timestamp"])
            logObj.put("type", log["type"])
            logObj.put("message", log["message"])
            logsArray.put(logObj)
        }
        val ret = JSObject()
        ret.put("logs", logsArray)
        call.resolve(ret)
    }

    @PluginMethod
    fun clearLogs(call: PluginCall) {
        TestDpiVpnService.logBuffer.clear()
        call.resolve()
    }

    @PluginMethod
    fun startVpn(call: PluginCall) {
        val mode = call.getString("mode") ?: "vpn"
        if (mode == "proxy" || mode == "http" || mode == "socks5") {
            startProxyService(call)
        } else {
            val vpnIntent = android.net.VpnService.prepare(context)
            if (vpnIntent != null) {
                startActivityForResult(call, vpnIntent, "vpnPermissionResult")
            } else {
                startVpnService(call)
            }
        }
    }

    @com.getcapacitor.annotation.ActivityCallback
    private fun vpnPermissionResult(call: PluginCall?, result: androidx.activity.result.ActivityResult) {
        if (call == null) return
        if (result.resultCode == android.app.Activity.RESULT_OK) {
            startVpnService(call)
        } else {
            call.reject("VPN permission denied by user")
        }
    }

    private fun startProxyService(call: PluginCall) {
        val args = call.getString("args") ?: ""
        
        val intent = Intent(context, TestDpiProxyService::class.java).apply {
            action = "START"
            putExtra("args", args)
        }
        
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
            context.startForegroundService(intent)
        } else {
            context.startService(intent)
        }
        
        val ret = JSObject()
        ret.put("status", "starting")
        call.resolve(ret)
    }

    private fun startVpnService(call: PluginCall) {
        val args = call.getString("args") ?: ""
        val dns = call.getString("dns") ?: "8.8.8.8, 1.1.1.1"
        val mode = call.getString("mode") ?: "vpn"
        val splitTunnelMode = call.getString("splitTunnelMode") ?: "all"
        val selectedApps = ArrayList<String>()
        val jsArray = call.getArray("selectedApps")
        if (jsArray != null) {
            for (i in 0 until jsArray.length()) {
                try {
                    selectedApps.add(jsArray.getString(i))
                } catch (e: Exception) {}
            }
        }
        
        val tunMtu = call.getInt("tunMtu") ?: 1500
        val tunUdpTimeout = call.getInt("tunUdpTimeout") ?: 30
        val tunTcpAutoTuning = call.getBoolean("tunTcpAutoTuning") ?: false
        val tunLogLevel = call.getString("tunLogLevel") ?: "info"
        
        val intent = Intent(context, TestDpiVpnService::class.java).apply {
            action = "START"
            putExtra("args", args)
            putExtra("dns", dns)
            putExtra("mode", mode)
            putExtra("splitTunnelMode", splitTunnelMode)
            putStringArrayListExtra("selectedApps", selectedApps)
            putExtra("tunMtu", tunMtu)
            putExtra("tunUdpTimeout", tunUdpTimeout)
            putExtra("tunTcpAutoTuning", tunTcpAutoTuning)
            putExtra("tunLogLevel", tunLogLevel)
        }
        
        context.startService(intent)
        
        val ret = JSObject()
        ret.put("status", "starting")
        call.resolve(ret)
    }

    @PluginMethod
    fun stopVpn(call: PluginCall) {
        val vpnIntent = Intent(context, TestDpiVpnService::class.java).apply {
            action = "STOP"
        }
        context.startService(vpnIntent)
        
        val proxyIntent = Intent(context, TestDpiProxyService::class.java).apply {
            action = "STOP"
        }
        context.startService(proxyIntent)
        
        val ret = JSObject()
        ret.put("status", "stopping")
        call.resolve(ret)
    }

    @PluginMethod
    fun checkPort(call: PluginCall) {
        val port = call.getInt("port") ?: 0
        var available = true
        
        try {
            java.net.ServerSocket(port).use {
                // Port is available
            }
        } catch (e: Exception) {
            available = false
        }
        
        val ret = JSObject()
        ret.put("available", available)
        call.resolve(ret)
    }

    @PluginMethod
    fun getInstalledApps(call: PluginCall) {
        val pm = context.packageManager
        val appsArray = JSArray()
        val addedPackages = HashSet<String>()

        // Method 1: Query launcher activities (standard way)
        try {
            val intent = Intent(Intent.ACTION_MAIN, null)
            intent.addCategory(Intent.CATEGORY_LAUNCHER)
            
            val resolveInfos = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.TIRAMISU) {
                pm.queryIntentActivities(intent, android.content.pm.PackageManager.ResolveInfoFlags.of(0L))
            } else {
                pm.queryIntentActivities(intent, 0)
            }

            for (resolveInfo in resolveInfos) {
                val pkgName = resolveInfo.activityInfo.packageName
                if (addedPackages.contains(pkgName)) continue
                addedPackages.add(pkgName)

                val appObject = JSObject()
                appObject.put("packageName", pkgName)
                
                val appInfo = resolveInfo.activityInfo.applicationInfo
                if (appInfo != null) {
                    appObject.put("name", appInfo.loadLabel(pm).toString())
                    try {
                        val icon = appInfo.loadIcon(pm)
                        if (icon != null) {
                            appObject.put("icon", drawableToBase64(icon))
                        }
                    } catch (e: Exception) {}
                } else {
                    appObject.put("name", pkgName)
                }
                appsArray.put(appObject)
            }
        } catch (e: Exception) {
            android.util.Log.e("VpnPlugin", "Error in queryIntentActivities: ${e.message}")
        }

        // Method 2: Fallback to getInstalledPackages if list is still empty or to find more apps
        try {
            val packages = pm.getInstalledPackages(0)
            for (pkg in packages) {
                val pkgName = pkg.packageName
                if (addedPackages.contains(pkgName)) continue
                
                // Only add if it has a launch intent (to avoid system services)
                if (pm.getLaunchIntentForPackage(pkgName) != null) {
                    addedPackages.add(pkgName)
                    val appObject = JSObject()
                    appObject.put("packageName", pkgName)
                    val appInfo = pkg.applicationInfo
                    if (appInfo != null) {
                        appObject.put("name", appInfo.loadLabel(pm).toString())
                        try {
                            val icon = appInfo.loadIcon(pm)
                            if (icon != null) {
                                appObject.put("icon", drawableToBase64(icon))
                            }
                        } catch (e: Exception) {}
                    } else {
                        appObject.put("name", pkgName)
                    }
                    appsArray.put(appObject)
                }
            }
        } catch (e: Exception) {
            android.util.Log.e("VpnPlugin", "Error in getInstalledPackages: ${e.message}")
        }

        // Add the app itself if it's not in the list
        if (!addedPackages.contains(context.packageName)) {
            try {
                val appInfo = pm.getApplicationInfo(context.packageName, 0)
                val appObject = JSObject()
                appObject.put("packageName", context.packageName)
                appObject.put("name", appInfo.loadLabel(pm).toString())
                val icon = appInfo.loadIcon(pm)
                if (icon != null) {
                    appObject.put("icon", drawableToBase64(icon))
                }
                appsArray.put(appObject)
            } catch (e: Exception) {}
        }

        val ret = JSObject()
        ret.put("apps", appsArray)
        call.resolve(ret)
    }

    private fun drawableToBase64(drawable: Drawable): String {
        val bitmap = if (drawable is BitmapDrawable) {
            drawable.bitmap
        } else {
            val width = if (drawable.intrinsicWidth > 0) drawable.intrinsicWidth else 1
            val height = if (drawable.intrinsicHeight > 0) drawable.intrinsicHeight else 1
            val b = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(b)
            drawable.setBounds(0, 0, canvas.width, canvas.height)
            drawable.draw(canvas)
            b
        }
        
        // Scale the icon to save memory
        val scaledBitmap = Bitmap.createScaledBitmap(bitmap, 64, 64, true)
        val outputStream = java.io.ByteArrayOutputStream()
        scaledBitmap.compress(Bitmap.CompressFormat.PNG, 100, outputStream)
        val bytes = outputStream.toByteArray()
        return Base64.encodeToString(bytes, Base64.NO_WRAP)
    }
}
