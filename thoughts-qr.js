const qrImg = document.getElementById('qrCodeImg');
const qrLoading = document.getElementById('qrLoading');
const qrAlert = document.getElementById('qrAlert');

async function loadQr() {
  try {
    const res = await fetch('/api/thoughts/qr');
    const data = await res.json();
    if (!res.ok || data.status !== 1) {
      throw new Error(data.message || 'Unable to generate QR code.');
    }

    qrImg.src = data.qrDataUrl;
    qrImg.classList.remove('ws-hidden');
    qrLoading.classList.add('ws-hidden');
  } catch (err) {
    qrLoading.classList.add('ws-hidden');
    qrAlert.textContent = err.message || 'Failed to load QR code.';
    qrAlert.classList.remove('ws-hidden');
  }
}

loadQr();
