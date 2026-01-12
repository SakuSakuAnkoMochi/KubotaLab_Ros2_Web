const ensureFrameEntry = (frame) => {
    if (!tfGraph.has(frame)) {
        tfGraph.set(frame, new Map());
    }
};

const composeTransforms = (t1, t2) => {
    const rotated = rotateVector(t2.translation, t1.rotation);
    return {
        translation: {
            x: t1.translation.x + rotated.x,
            y: t1.translation.y + rotated.y,
            z: t1.translation.z + rotated.z
        },
        rotation: normalizeQuaternion(quaternionMultiply(t1.rotation, t2.rotation))
    };
};

const identityTransform = () => ({
    translation: { x: 0.0, y: 0.0, z: 0.0 },
    rotation: { x: 0.0, y: 0.0, z: 0.0, w: 1.0 }
});

const storeTransform = (parent, child, transform) => {
    if (!parent || !child) {
        return;
    }
    ensureFrameEntry(parent);
    ensureFrameEntry(child);
    const normalizedTransform = {
        translation: {
            x: transform.translation.x,
            y: transform.translation.y,
            z: transform.translation.z
        },
        rotation: normalizeQuaternion(transform.rotation)
    };
    tfGraph.get(parent).set(child, normalizedTransform);
    tfGraph.get(child).set(parent, invertTransform(normalizedTransform));
};

const handleTfMessage = (message) => {
    if (!message || !Array.isArray(message.transforms)) {
        return;
    }
    message.transforms.forEach((transform) => {
        const parent = normalizeFrameId(transform.header.frame_id);
        const child = normalizeFrameId(transform.child_frame_id);
        if (!parent || !child) {
            return;
        }
        storeTransform(parent, child, transform.transform);
    });
};
tfTopic.subscribe(handleTfMessage);
tfStaticTopic.subscribe(handleTfMessage);