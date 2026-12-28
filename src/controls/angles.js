import { Spherical } from 'three'
import openEditor from '../ui/dialog-editor.js'

const yawValue = document.getElementById('yaw')
const pitchValue = document.getElementById('pitch')

/**
 * Open the editor dialog for one of the raw angle values.
 *
 * @param {number} value Raw value to prefill.
 * @param {string} label Accessible input label.
 * @param {(value: number) => void} apply Callback for a valid number.
 */
const editAngle = (value, label, apply) => {
    openEditor({
        value: String(value),
        label,
        onCommit: text => {
            const input = text.trim()
            const angle = Number(input)
            if (input === '' || !Number.isFinite(angle)) return 'Enter a number'

            apply(angle)
        },
    })
}

/**
 * Connect the yaw and pitch readouts to the viewer camera.
 *
 * @param {import('skinview3d').SkinViewer} viewer 3D skin viewer.
 * @returns {{ updateAngles: () => void, setCameraAngles: (yaw: number, pitch: number) => void }} Angle controls.
 */
const setupAngles = viewer => {
    let rawYaw = 0
    let rawPitch = 0

    const updateAngles = () => {
        rawYaw = (((viewer.controls.getAzimuthalAngle() * 180) / Math.PI - 90 + 540) % 360) - 180
        rawPitch = ((Math.PI / 2 - viewer.controls.getPolarAngle()) * 180) / Math.PI
        yawValue.textContent = rawYaw.toFixed(1)
        pitchValue.textContent = rawPitch.toFixed(1)
    }

    /**
     * Point the camera at the given yaw and pitch, in degrees.
     *
     * @param {number} yaw Horizontal orbit angle in degrees.
     * @param {number} pitch Vertical orbit angle in degrees.
     */
    const setCameraAngles = (yaw, pitch) => {
        const offset = viewer.camera.position.clone().sub(viewer.controls.target)
        const spherical = new Spherical().setFromVector3(offset)
        spherical.theta = ((yaw - 270) * Math.PI) / 180
        spherical.phi = ((90 - pitch) * Math.PI) / 180
        offset.setFromSpherical(spherical)
        viewer.camera.position.copy(viewer.controls.target).add(offset)
        viewer.controls.update()
        updateAngles()
    }

    viewer.controls.addEventListener('change', updateAngles)

    yawValue.addEventListener('click', () => {
        editAngle(rawYaw, 'Edit yaw', yaw => setCameraAngles(yaw, rawPitch))
    })

    pitchValue.addEventListener('click', () => {
        editAngle(rawPitch, 'Edit pitch', pitch => setCameraAngles(rawYaw, pitch))
    })

    return { updateAngles, setCameraAngles }
}

export default setupAngles
