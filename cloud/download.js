const params = new URLSearchParams(window.location.search);
const photoId = params.get("id");

if (photoId) {
    const CLOUD_NAME = "duo1jqvqf";

    // Preview image (safe to show)
    const previewUrl =
        `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${photoId}.png`;

    // FORCE DOWNLOAD (prevents Cloudinary page)
    const downloadUrl =
        `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/fl_attachment/${photoId}.png`;

    const img = document.getElementById("photo");
    const btn = document.getElementById("downloadBtn");
    const hint = document.getElementById("hintText");

    img.src = previewUrl;

    function triggerDownload() {
        const a = document.createElement("a");
        a.href = downloadUrl;
        a.download = "photobooth-photo.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }

    // Detect mobile device
    const isMobile =
        /Android|iPhone|iPad|iPod|Opera Mini|IEMobile/i.test(navigator.userAgent);

    if (isMobile) {
        hint.innerText = "Tap anywhere to download";

        // One tap anywhere triggers download
        document.body.addEventListener(
            "click",
            () => {
                triggerDownload();
            },
            { once: true }
        );

        // Hide button on mobile (clean look)
        btn.style.display = "none";
    } else {
        // Desktop: normal button click
        btn.addEventListener("click", triggerDownload);
    }
}
