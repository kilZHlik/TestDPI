package com.testdpi

import android.os.Bundle
import android.util.Log
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        Log.i("TestDpi", "MainActivity onCreate started")
        registerPlugin(VpnPlugin::class.java)
        super.onCreate(savedInstanceState)
        Log.i("TestDpi", "MainActivity onCreate finished")
    }
}
