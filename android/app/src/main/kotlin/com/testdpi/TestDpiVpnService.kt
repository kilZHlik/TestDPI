package com.testdpi

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.VpnService
import android.os.Build
import android.os.ParcelFileDescriptor
import android.system.Os
import android.system.OsConstants
import android.util.Log
import java.io.FileDescriptor
import java.io.IOException

class TestDpiVpnService : VpnService() {
    private external fun startNativeProcess(cmd: Array<String>, preserveFd: Int, pipes: IntArray): Int

    companion object {
        private var isLibraryLoaded = false
        
        fun loadNativeLibrary() {
            if (!isLibraryLoaded) {
                try {
                    System.loadLibrary("process_runner")
                    isLibraryLoaded = true
                } catch (e: Exception) {
                    Log.e("TestDpiVpn", "Failed to load native library: ${e.message}")
                }
            }
        }
        
        var isRunning = false
        val logBuffer = java.util.concurrent.ConcurrentLinkedQueue<Map<String, String>>()
        
        fun addLog(type: String, message: String) {
            val time = java.text.SimpleDateFormat("HH:mm:ss", java.util.Locale.getDefault()).format(java.util.Date())
            logBuffer.add(mapOf("timestamp" to time, "type" to type, "message" to message))
            while (logBuffer.size > 200) {
                logBuffer.poll()
            }
        }
    }

    private var vpnInterface: ParcelFileDescriptor? = null
    private var binaryPid: Int = -1
    
    private val CHANNEL_ID = "TestDpiVpnChannel"
    private val NOTIFICATION_ID = 1

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val name = "TestDPI Service"
            val descriptionText = "TestDPI service notification"
            val importance = NotificationManager.IMPORTANCE_LOW
            val channel = NotificationChannel(CHANNEL_ID, name, importance).apply {
                description = descriptionText
            }
            val notificationManager: NotificationManager =
                getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            notificationManager.createNotificationChannel(channel)
        }
    }

    private fun getNotification(text: String): Notification {
        val intent = Intent(this, MainActivity::class.java)
        val pendingIntent = PendingIntent.getActivity(
            this, 0, intent,
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) PendingIntent.FLAG_IMMUTABLE else 0
        )

        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
        } else {
            Notification.Builder(this)
        }

        return builder
            .setContentTitle("TestDPI")
            .setContentText(text)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentIntent(pendingIntent)
            .build()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val action = intent?.action
        if (action == "STOP") {
            stopVpn()
            return START_NOT_STICKY
        }

        startVpn(intent)
        return START_STICKY
    }

    private fun startVpn(intent: Intent?) {
        stopOldProcesses()
        
        try {
            val mode = intent?.getStringExtra("mode") ?: "vpn"
            val args = intent?.getStringExtra("args") ?: ""

            if (mode == "vpn") {
                startForeground(NOTIFICATION_ID, getNotification("VPN mode active"))
                
                val builder = Builder()
                    .setSession("TestDPI")
                    .setMtu(1500)
                    .addAddress("10.0.0.1", 24)
                    .addAddress("fd00:1:fd00:1:fd00:1:fd00:1", 128)
                    .addRoute("0.0.0.0", 0) // IPv4 all traffic
                    .addRoute("::", 0)      // IPv6 all traffic
                    
                val dnsString = intent?.getStringExtra("dns") ?: "8.8.8.8"
                dnsString.split(",").map { it.trim() }.forEach { dns ->
                    if (dns.isNotEmpty()) {
                        try {
                            // Extract IP if it has port
                            val ip = if (dns.contains(":")) dns.substringBefore(":") else dns
                            builder.addDnsServer(ip)
                        } catch (e: Exception) {
                            Log.e("TestDpiVpn", "Invalid DNS address: $dns")
                        }
                    }
                }

                val splitTunnelMode = intent?.getStringExtra("splitTunnelMode") ?: "all"
                val selectedApps = intent?.getStringArrayListExtra("selectedApps") ?: arrayListOf()

                when (splitTunnelMode) {
                    "whitelist" -> {
                        selectedApps.forEach { pkg ->
                            try {
                                builder.addAllowedApplication(pkg)
                            } catch (e: Exception) {
                                Log.e("TestDpiVpn", "Error adding application to whitelist: $pkg")
                            }
                        }
                    }
                    "blacklist" -> {
                        selectedApps.forEach { pkg ->
                            try {
                                builder.addDisallowedApplication(pkg)
                            } catch (e: Exception) {
                                Log.e("TestDpiVpn", "Error adding application to blacklist: $pkg")
                            }
                        }
                    }
                }

                if (splitTunnelMode != "whitelist") {
                    try {
                        builder.addDisallowedApplication(packageName)
                    } catch (e: Exception) {
                        Log.e("TestDpiVpn", "Failed to exclude the app itself from the tunnel")
                    }
                }

                builder.setBlocking(true)
                vpnInterface = builder.establish()
                Log.i("TestDpiVpn", "VPN Interface established")
                
                val fd = vpnInterface?.fd ?: -1
                if (fd != -1) {
                    loadNativeLibrary()
                    try {
                        android.system.Os.setenv("TUN_FD", fd.toString(), true)
                    } catch (e: Exception) {
                        Log.e("TestDpiVpn", "Failed to set TUN_FD: ${e.message}")
                    }
                    startSpoofDpi(args, fd)
                    isRunning = true
                } else {
                    Log.e("TestDpiVpn", "Failed to get VPN fd")
                    stopVpn()
                }
            } else {
                Log.e("TestDpiVpn", "TestDpiVpnService called with mode != vpn")
                stopVpn()
            }

        } catch (e: Exception) {
            Log.e("TestDpiVpn", "Start error: ${e.message}")
            stopVpn()
        }
    }

    private fun startSpoofDpi(args: String, fd: Int) {
        val binaryPath = "${applicationContext.applicationInfo.nativeLibraryDir}/libspoofdpi.so"
        
        val command = mutableListOf<String>()
        command.add(binaryPath)
        
        // Parse args string into list
        val argsList = args.split(" ").filter { it.isNotEmpty() }
        command.addAll(argsList)
        
        val commandStr = command.joinToString(" ")
        Log.i("TestDpiVpn", "Starting spoofdpi: $commandStr")
        
        val cleanCommandStr = commandStr.replace(binaryPath, "libspoofdpi.so")
        addLog("debug", "Starting spoofdpi: $cleanCommandStr")
        
        val pipes = IntArray(2)
        val pid = startNativeProcess(command.toTypedArray(), fd, pipes)
        
        if (pid > 0) {
            binaryPid = pid
            val stdoutFd = pipes[0]
            val stderrFd = pipes[1]
            
            val stdoutPfd = ParcelFileDescriptor.adoptFd(stdoutFd)
            val stderrPfd = ParcelFileDescriptor.adoptFd(stderrFd)
            
            Thread {
                try {
                    ParcelFileDescriptor.AutoCloseInputStream(stdoutPfd).bufferedReader().useLines { lines ->
                        lines.forEach { 
                            Log.i("spoofdpi", it)
                            addLog("info", "[spoofdpi] $it")
                        }
                    }
                } catch (e: Exception) {}
            }.start()
            
            Thread {
                try {
                    ParcelFileDescriptor.AutoCloseInputStream(stderrPfd).bufferedReader().useLines { lines ->
                        lines.forEach { 
                            Log.e("spoofdpi", it)
                            addLog("error", "[spoofdpi] $it")
                        }
                    }
                } catch (e: Exception) {}
            }.start()
        } else {
            Log.e("TestDpiVpn", "Failed to start spoofdpi native process")
            addLog("error", "Failed to start spoofdpi native process")
        }
    }

    private fun stopVpn() {
        isRunning = false
        stopOldProcesses()
        stopForeground(true)
        stopSelf()
        Log.i("TestDpiVpn", "VPN Stopped")
    }

    private fun stopOldProcesses() {
        if (binaryPid > 0) {
            try {
                android.system.Os.kill(binaryPid, android.system.OsConstants.SIGKILL)
            } catch (e: Exception) {
                Log.e("TestDpiVpn", "Failed to kill spoofdpi: ${e.message}")
            }
            binaryPid = -1
        }
        vpnInterface?.close()
        vpnInterface = null
    }

    override fun onDestroy() {
        stopVpn()
        super.onDestroy()
    }
}

