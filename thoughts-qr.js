const qrImg = document.getElementById('qrCodeImg');
const qrLoading = document.getElementById('qrLoading');
const qrTargetUrl = document.getElementById('qrTargetUrl');
const qrAlert = document.getElementById('qrAlert');
const copyBtn = document.getElementById('copyQrUrlBtn');
const downloadBtn = document.getElementById('downloadQrBtn');
const printBtn = document.getElementById('printQrBtn');
const openFormLink = document.getElementById('openFormLink');

let resolvedUrl = '';

async function loadQr() {
  try {
    const res = await fetch('/api/thoughts/qr');
    const data = await res.json();
    if (!res.ok || data.status !== 1) {
      throw new Error(data.message || 'Unable to generate QR code.');
    }

    resolvedUrl = data.targetUrl;
    qrImg.src = data.qrDataUrl;
    qrImg.classList.remove('ws-hidden');
    qrLoading.classList.add('ws-hidden');
    qrTargetUrl.textContent = resolvedUrl;
    downloadBtn.href = data.qrDataUrl;
    openFormLink.href = resolvedUrl;
  } catch (err) {
    qrLoading.classList.add('ws-hidden');
    qrAlert.textContent = err.message || 'Failed to load QR code.';
    qrAlert.classList.remove('ws-hidden');
  }
}

copyBtn.addEventListener('click', async () => {
  if (!resolvedUrl) return;
  try {
    await navigator.clipboard.writeText(resolvedUrl);
    copyBtn.innerHTML = `<i class="fa-solid fa-check"></i> Copied`;
    setTimeout(() => {
      copyBtn.innerHTML = `<i class="fa-regular fa-copy"></i> Copy`;
    }, 1800);
  } catch {
    // Fallback ignored if clipboard blocked
  }
});

printBtn.addEventListener('click', () => window.print());

loadQr();
