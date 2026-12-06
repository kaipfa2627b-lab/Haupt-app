package com.example.schulordnerai.launcher

import android.app.admin.DeviceAdminReceiver

/**
 * Wird nur aktiv, wenn das Tablet ausdrücklich als Geräteinhaber (Device Owner)
 * eingerichtet wurde. Die App aktiviert diese Rolle niemals selbstständig.
 */
class SchulOrdnerDeviceAdminReceiver : DeviceAdminReceiver()
