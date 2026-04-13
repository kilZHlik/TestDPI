package com.testdpi

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.IBinder
import android.util.Log
import java.io.IOException

class TestDpiProxyService : Service() {
    private var binaryProcess: Process? = null
    private val CHANNEL_ID = "TestDpiProxyChannel"
    private val NOTIFICATION_ID = 2

    override fun onCreate() {
        super.onCreate()
        createNotificationChannel()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val name = "TestDPI Proxy Service"
            val descriptionText = "TestDPI service notification (Proxy)"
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
            .setContentTitle("TestDPI (Proxy)")
            .setContentText(text)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentIntent(pendingIntent)
            .build()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val action = intent?.action
        if (action == "STOP") {
            stopProxy()
            return START_NOT_STICKY
        }

        startProxy(intent)
        return START_STICKY
    }

    private fun startProxy(intent: Intent?) {
        stopOldProcesses()
        try {
            val args = intent?.getStringExtra("args") ?: ""

            startForeground(NOTIFICATION_ID, getNotification("Proxy mode active"))
            Log.i("TestDpiProxy", "Starting in PROXY mode")

            startSpoofDpiBinary(args)
            TestDpiVpnService.isRunning = true

        } catch (e: Exception) {
            Log.e("TestDpiProxy", "Start error: ${e.message}")
            stopProxy()
        }
    }

    private fun startSpoofDpiBinary(args: String) {
        val binaryPath = "${applicationContext.applicationInfo.nativeLibraryDir}/libspoofdpi.so"
        try {
            val command = "$binaryPath $args"
            Log.i("TestDpiProxy", "Starting spoofdpi: $command")
            TestDpiVpnService.addLog("debug", "Starting spoofdpi: libspoofdpi.so $args")
            
            val process = Runtime.getRuntime().exec(command)
            binaryProcess = process
            
            Thread {
                try {
                    process.inputStream.bufferedReader().useLines { lines ->
                        lines.forEach { 
                            Log.i("spoofdpi", it)
                            TestDpiVpnService.addLog("info", "[spoofdpi] $it")
                        }
                    }
                } catch (e: Exception) {}
            }.start()
            
            Thread {
                try {
                    process.errorStream.bufferedReader().useLines { lines ->
                        lines.forEach { 
                            Log.e("spoofdpi", it)
                            TestDpiVpnService.addLog("error", "[spoofdpi] $it")
                        }
                    }
                } catch (e: Exception) {}
            }.start()
        } catch (e: IOException) {
            Log.e("TestDpiProxy", "Error starting spoofdpi: ${e.message}")
            TestDpiVpnService.addLog("error", "Error starting spoofdpi: ${e.message}")
        }
    }

    private fun stopProxy() {
        TestDpiVpnService.isRunning = false
        stopOldProcesses()
        stopForeground(true)
        stopSelf()
        Log.i("TestDpiProxy", "Proxy Stopped")
    }

    private fun stopOldProcesses() {
        binaryProcess?.destroy()
        binaryProcess = null
    }

    override fun onDestroy() {
        stopProxy()
        super.onDestroy()
    }
}
