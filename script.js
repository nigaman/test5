let stream = null;
let capturedPhotoBlob = null;
let polaroidPhotoBlob = null;

/* ================= CLOUDINARY CONFIG ================= */
const CLOUD_NAME = "duo1jqvqf";                 // your cloud name
const UPLOAD_PRESET = "photobooth_unsigned";   // your unsigned preset

/* ================= SCREEN HANDLER ================= */
function showScreen(screenNumber) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });

    const target = document.getElementById(`screen${screenNumber}`);
    if (target) target.classList.add('active');

    if (screenNumber === 2) {
        startCamera();
    }
}

/* ================= CAMERA ================= */
async function startCamera() {
    const video = document.getElementById('video');
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user' },
            audio: false
        });
        video.srcObject = stream;
    } catch (err) {
        console.error('Camera access error:', err);
    }
}

function stopCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
}

/* ================= CREATE POLAROID ================= */
function createPolaroidPhoto(photoBlob, text = '') {
    return new Promise(resolve => {
        const img = new Image();
        img.onload = () => {

            const POLAROID_WIDTH = 600;
            const BORDER = 30;
            const TEXT_HEIGHT = 90;

            const PHOTO_RATIO = img.width / img.height;
            const PHOTO_WIDTH = POLAROID_WIDTH - BORDER * 2;
            const PHOTO_HEIGHT = Math.floor(PHOTO_WIDTH / PHOTO_RATIO);

            const CANVAS_HEIGHT = PHOTO_HEIGHT + BORDER * 2 + TEXT_HEIGHT;

            const canvas = document.createElement('canvas');
            canvas.width = POLAROID_WIDTH;
            canvas.height = CANVAS_HEIGHT;
            const ctx = canvas.getContext('2d');

            /* White background */
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            /* Photo */
            ctx.drawImage(img, BORDER, BORDER, PHOTO_WIDTH, PHOTO_HEIGHT);

            /* Bottom text */
            if (text) {
                ctx.fillStyle = '#000000';
                ctx.font = '28px Segoe Script';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';

                const textY = PHOTO_HEIGHT + BORDER + TEXT_HEIGHT / 2 + 5;
                wrapText(ctx, text, POLAROID_WIDTH / 2, textY, POLAROID_WIDTH - 60, 32);
            }

            canvas.toBlob(blob => resolve(blob), 'image/png');
        };

        img.src = URL.createObjectURL(photoBlob);
    });
}

/* ================= TEXT WRAP ================= */
function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let offsetY = 0;

    for (let i = 0; i < words.length; i++) {
        const testLine = line + words[i] + ' ';
        if (ctx.measureText(testLine).width > maxWidth && i > 0) {
            ctx.fillText(line.trim(), x, y + offsetY);
            line = words[i] + ' ';
            offsetY += lineHeight;
        } else {
            line = testLine;
        }
    }
    ctx.fillText(line.trim(), x, y + offsetY);
}

/* ================= CAPTURE PHOTO ================= */
function capturePhoto() {
    const video = document.getElementById('video');
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    /* Unmirror capture */
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    canvas.toBlob(blob => {
        capturedPhotoBlob = blob;

        createPolaroidPhoto(blob).then(polaroidBlob => {
            polaroidPhotoBlob = polaroidBlob;
            const url = URL.createObjectURL(polaroidBlob);

            const displayedPhoto = document.getElementById('displayed-photo');
            const finalPhoto = document.getElementById('final-photo');

            if (displayedPhoto) displayedPhoto.src = url;
            if (finalPhoto) finalPhoto.src = url;

            stopCamera();
            showScreen(3);

            setTimeout(() => {
                showScreen(4);
            }, 2500);
        });
    }, 'image/png');
}

/* ================= CLOUDINARY UPLOAD ================= */
async function uploadToCloudinary(blob, id) {
    const fd = new FormData();
    fd.append("file", blob);
    fd.append("upload_preset", UPLOAD_PRESET);
    fd.append("public_id", "photobooth/" + id);

    const r = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
        { method: "POST", body: fd }
    );

    const j = await r.json();
    return j.secure_url;
}

/* ================= QR GENERATION ================= */
function generateQR(url) {
    const qrCanvas = document.getElementById("qr-code-canvas");
    if (!qrCanvas) return;

    const size = 200;
    qrCanvas.width = size;
    qrCanvas.height = size;

    const ctx = qrCanvas.getContext("2d");
    ctx.clearRect(0, 0, size, size);

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src =
        "https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=" +
        encodeURIComponent(url);

    img.onload = () => ctx.drawImage(img, 0, 0, size, size);
}

/* ================= GO TO DOWNLOAD (FIXED) ================= */
async function goToDownload() {
    if (!capturedPhotoBlob) return;

    const message = document.getElementById('message-input').value.trim();

    /* Create final polaroid */
    const polaroidBlob = await createPolaroidPhoto(capturedPhotoBlob, message);
    polaroidPhotoBlob = polaroidBlob;

    const localUrl = URL.createObjectURL(polaroidBlob);

    const displayedPhoto = document.getElementById('displayed-photo');
    const finalPhoto = document.getElementById('final-photo');

    if (displayedPhoto) displayedPhoto.src = localUrl;
    if (finalPhoto) finalPhoto.src = localUrl;

    showScreen(5);

    /* Unique ID */
    const photoId = "photo_" + Date.now();

    /* Upload to Cloudinary */
    await uploadToCloudinary(polaroidBlob, photoId);

    /* 🔥 QR POINTS TO YOUR CUSTOM PAGE */
    const downloadPageUrl =
        `https://photobooth39.netlify.app/download.html?id=photobooth/${photoId}`;

    generateQR(downloadPageUrl);
}

/* ================= RESET ================= */
function resetAndRestart() {
    capturedPhotoBlob = null;
    polaroidPhotoBlob = null;

    const msg = document.getElementById('message-input');
    if (msg) msg.value = '';

    const qrCanvas = document.getElementById("qr-code-canvas");
    if (qrCanvas) {
        const ctx = qrCanvas.getContext("2d");
        ctx.clearRect(0, 0, qrCanvas.width, qrCanvas.height);
    }

    showScreen(1);
}
