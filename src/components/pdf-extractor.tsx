import { useEffect } from 'react';
import { View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { assertReadable, maxPages, maxText, type Page } from '../documents';
import runtime from '../generated/pdf-runtime';

const script = runtime.replace(/<\/script/gi, '<\\/script');
const html = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; connect-src 'none'; base-uri 'none'; form-action 'none'"><script>${script}</script>`;

type Props = {
  encoded: string;
  onProgress: (current: number, total: number) => void;
  onSuccess: (pages: Page[]) => void;
  onFailure: (message: string) => void;
};

export function PdfExtractor({ encoded, onProgress, onSuccess, onFailure }: Props) {
  useEffect(() => {
    const timeout = setTimeout(() => onFailure('Impor PDF terlalu lama. Coba impor bagian yang lebih kecil.'), 120_000);
    return () => clearTimeout(timeout);
  }, [onFailure]);

  function receive({ nativeEvent }: WebViewMessageEvent) {
    try {
      const message = JSON.parse(nativeEvent.data);
      if (typeof message.error === 'string') {
        onFailure(message.error);
      } else if (Array.isArray(message.pages) && message.pages.every((page: Page) => typeof page?.text === 'string')) {
        assertReadable(message.pages);
        onSuccess(message.pages);
      } else if (Number.isInteger(message.index) && Number.isInteger(message.total)) {
        onProgress(message.index, message.total);
      }
    } catch (error) {
      onFailure(error instanceof Error ? error.message : 'PDF tidak dapat diimpor.');
    }
  }

  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" pointerEvents="none"
      style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}>
      <WebView
        source={{ html }}
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={({ url }) => url === 'about:blank'}
        injectedJavaScript={`globalThis.extractLangkahPdf(${JSON.stringify(encoded)}, ${maxPages}, ${maxText}); true;`}
        onMessage={receive}
        onError={() => onFailure('Pembaca PDF tidak dapat dimulai.')}
        onContentProcessDidTerminate={() => onFailure('PDF terlalu besar untuk diproses pada perangkat ini.')}
        onRenderProcessGone={() => onFailure('PDF terlalu besar untuk diproses pada perangkat ini.')}
        allowFileAccess={false}
        allowUniversalAccessFromFileURLs={false}
        javaScriptCanOpenWindowsAutomatically={false}
        setSupportMultipleWindows={false}
        mixedContentMode="never"
        domStorageEnabled={false}
        cacheEnabled={false}
      />
    </View>
  );
}
