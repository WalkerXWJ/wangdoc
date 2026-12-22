import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.wangdoc.reader',
  appName: '网道阅读器',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    // 站点为 https，无需明文流量
  },
  ios: {
    // 安全区由 CSS env() 自己处理，避免原生再加一层内边距
    contentInset: 'never',
    limitsNavigationsToAppBoundDomains: false,
  },
  server: {
    androidScheme: 'https',
  },
  plugins: {
    // 原生 HTTP：绕开 WebView 的跨域限制/网络怪癖，章节抓取更稳
    CapacitorHttp: {
      enabled: true,
    },
    SplashScreen: {
      launchShowDuration: 600,
      backgroundColor: '#ffffff',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
}

export default config
