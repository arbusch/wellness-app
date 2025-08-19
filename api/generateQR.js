const qrcode = require('qrcode');

const secret = 'H5RWIWSDJVOVUMZXIA2DYJBWFFQSQ4ZYIFGXOZB7HR5UYJJULNZA';
const userEmail = 'test@example.com';
const issuer = 'WellnessApp';

// Construct the otpauth URL in the correct format
const otpauthURL = `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(userEmail)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;

qrcode.toFile('2fa-qr.png', otpauthURL, {
  width: 250,
}, function (err) {
  if (err) throw err;
  console.log('QR code saved to 2fa-qr.png');
});
