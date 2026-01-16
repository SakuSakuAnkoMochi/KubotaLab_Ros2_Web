map.subscribe(function (message) {
    console.log('Received map');
    const canvas = document.getElementById('layer1');
    const context = canvas.getContext('2d');
    const width = message.info.width;
    const height = message.info.height;
    const data = message.data;

    const imageCanvas = document.createElement('canvas');
    imageCanvas.width = width;
    imageCanvas.height = height;
    const imageCtx = imageCanvas.getContext('2d');
    const imageData = imageCtx.createImageData(width, height);
    for (let i = 0; i < data.length; i++) {
        const value = data[i];
        let color;
        if (value === -1) {
            color = 127; // Unknown
        } else {
            color = 255 - (value * 255 / 100); // Occupied or Free
        }
        imageData.data[i * 4] = color;     // R
        imageData.data[i * 4 + 1] = color; // G
        imageData.data[i * 4 + 2] = color; // B
        imageData.data[i * 4 + 3] = 255;   // A
    }
    imageCtx.putImageData(imageData, 0, 0);

    context.clearRect(0, 0, canvas.width, canvas.height);
    const scale = Math.min(canvas.width / width, canvas.height / height);
    const offsetX = (canvas.width - width * scale) / 2;
    const offsetY = (canvas.height - height * scale) / 2;

    context.save();
    context.translate(offsetX, offsetY + height * scale);
    context.scale(scale, -1*scale);
    context.drawImage(imageCanvas, 0, 0);
    context.restore();

    mapInfo = {
        resolution: message.info.resolution,
        width: width,
        height: height,
        origin: message.info.origin,
        _originYaw: quaternionToYaw(message.info.origin.orientation)
    };
    mapRenderInfo = { scale, offsetX, offsetY, width, height };
});