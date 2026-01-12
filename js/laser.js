const computeTransform = (fromFrame, toFrame) => {
    const start = normalizeFrameId(fromFrame);
    const goal = normalizeFrameId(toFrame);
    if (!start || !goal) {
        return null;
    }

    if (start === goal) {
        return identityTransform();
    }

    const visited = new Set();
    const queue = [];
    queue.push({ frame: start, transform: identityTransform() });
    visited.add(start);

    while (queue.length > 0) {
        const current = queue.shift();
        const neighbors = tfGraph.get(current.frame);
        if (!neighbors) {
            continue;
        }
        for (const [neighborFrame, neighborTransform] of neighbors.entries()) {
            if (visited.has(neighborFrame)) {
                continue;
            }
            const composed = composeTransforms(current.transform, neighborTransform);
            if (neighborFrame === goal) {
                return composed;
            }
            visited.add(neighborFrame);
            queue.push({ frame: neighborFrame, transform: composed });
        }
    }
    return null;
};
//frameIDの先頭のスラッシュをとっているだけ
const normalizeFrameId = (frameId) => {
    if (!frameId) {
        return '';
    }
    return frameId.charAt(0) === '/' ? frameId.substring(1) : frameId;
};
const projectToCanvas = (point) => {
    if (!mapInfo || !mapRenderInfo) {
        return null;
    }

    const yaw = mapInfo._originYaw || 0;
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const tx = point.x - mapInfo.origin.position.x;
    const ty = point.y - mapInfo.origin.position.y;

    const cellX = (cosYaw * tx + sinYaw * ty) / mapInfo.resolution;
    const cellY = (-sinYaw * tx + cosYaw * ty) / mapInfo.resolution;

    if (cellX < 0 || cellY < 0 || cellX >= mapInfo.width || cellY >= mapInfo.height) {
        return null;
    }

    const pixelX = cellX + 0.5; // align with cell center
    const pixelY = mapInfo.height - cellY - 0.5;

    return {
        x: mapRenderInfo.offsetX + pixelX * mapRenderInfo.scale,
        y: mapRenderInfo.offsetY + pixelY * mapRenderInfo.scale
    };
};
laser.subscribe(function (message) {
    const canvas = document.getElementById('layer2');
    const context = canvas.getContext('2d');

    if (!mapInfo) {
        if (!mapWarned) {
            console.warn('Map info not ready, skip laser overlay.');
            mapWarned = true;
        }
        return;
    }

    mapWarned = false;

    if (!laserFrameId) {
        laserFrameId = normalizeFrameId(message.header.frame_id);
        if (laserFrameId.length === 0) {
            console.warn('Laser frame id is empty, skip alignment.');
            return;
        }
    }

    laserTransform = computeTransform(fixedFrame, laserFrameId);

    if (!laserTransform) {
        if (!transformWarned) {
            console.warn('Laser transform not available yet.');
            transformWarned = true;
        }
        return;
    }

    transformWarned = false;

    const laserRotation = laserTransform.rotation;
    const laserTranslation = laserTransform.translation;

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = 'red';

    const angleMin = message.angle_min;
    const angleIncrement = message.angle_increment;
    const rangeMax = message.range_max;

    for (let i = 0; i < message.ranges.length; i++) {
        const range = message.ranges[i];
        if (!Number.isFinite(range) || range <= 0.01 || range > rangeMax) {
            continue;
        }
        const angle = angleMin + i * angleIncrement;
        const pointInLaser = {
            x: range * Math.cos(angle),
            y: range * Math.sin(angle),
            z: 0.0
        };

        const rotated = rotateVector(pointInLaser, laserRotation);
        const pointInMap = {
            x: laserTranslation.x + rotated.x,
            y: laserTranslation.y + rotated.y,
            z: laserTranslation.z + rotated.z
        };

        const canvasPoint = projectToCanvas(pointInMap);
        if (!canvasPoint) {
            continue;
        }

        context.fillRect(canvasPoint.x - 1, canvasPoint.y - 1, 2, 2);
    }
});