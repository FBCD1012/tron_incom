export function tronLinkOpenDappUrl(targetUrl: string) {
  const param = encodeURIComponent(
    JSON.stringify({ url: targetUrl, action: 'open', protocol: 'tronlink', version: '1.0' })
  );
  return `tronlinkoutside://pull.activity?param=${param}`;
}

export function isProbablyMobile() {
  const ua = navigator.userAgent.toLowerCase();
  return /android|iphone|ipad|ipod/.test(ua);
}

