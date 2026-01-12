const quaternionToYaw = (q) => {
    return Math.atan2(2.0 * (q.w * q.z + q.x * q.y), 1.0 - 2.0 * (q.y * q.y + q.z * q.z));
};

const rotateVector = (vector, quaternion) => {
    const { x, y, z, w } = quaternion;
    const vx = vector.x;
    const vy = vector.y;
    const vz = vector.z;

    const uvx = y * vz - z * vy;
    const uvy = z * vx - x * vz;
    const uvz = x * vy - y * vx;

    const uuvx = y * uvz - z * uvy;
    const uuvy = z * uvx - x * uvz;
    const uuvz = x * uvy - y * uvx;

    const s = 2.0 * w;
    return {
        x: vx + uvx * s + uuvx * 2.0,
        y: vy + uvy * s + uuvy * 2.0,
        z: vz + uvz * s + uuvz * 2.0
    };
};

const quaternionMultiply = (q1, q2) => ({
    x: q1.w * q2.x + q1.x * q2.w + q1.y * q2.z - q1.z * q2.y,
    y: q1.w * q2.y - q1.x * q2.z + q1.y * q2.w + q1.z * q2.x,
    z: q1.w * q2.z + q1.x * q2.y - q1.y * q2.x + q1.z * q2.w,
    w: q1.w * q2.w - q1.x * q2.x - q1.y * q2.y - q1.z * q2.z
});

const normalizeQuaternion = (q) => {
    const norm = Math.hypot(q.x, q.y, q.z, q.w) || 1.0;
    return {
        x: q.x / norm,
        y: q.y / norm,
        z: q.z / norm,
        w: q.w / norm
    };
};
const invertTransform = (transform) => {
    const invRotation = normalizeQuaternion({
        x: -transform.rotation.x,
        y: -transform.rotation.y,
        z: -transform.rotation.z,
        w: transform.rotation.w
    });
    const invTranslation = rotateVector({
        x: -transform.translation.x,
        y: -transform.translation.y,
        z: -transform.translation.z
    }, invRotation);
    return {
        translation: invTranslation,
        rotation: invRotation
    };
};