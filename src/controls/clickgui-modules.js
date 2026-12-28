import { LIGHT_DIRECTIONS } from './light-direction.js'

const LIGHT_DIRECTION_DESCRIPTIONS = new Map([
    ['FrontLighting', 'Places the key light in front of the character and aims the camera at the lit side.'],
    ['Front-SideLighting', 'Lights the character from the front and side for a balanced three-quarter view.'],
    ['SideLighting', 'Lights the character from the side to show the profile and shadow shape.'],
    ['Backlighting', 'Places the light behind the character for a rim-lit silhouette.'],
    ['TopLighting', 'Lights the character from above and moves the camera to match the shadow.'],
    ['UnderLighting', 'Lights the character from below for a dramatic low-angle look.'],
])

/**
 * Build the shared definitions for ClickGUI buttons, their settings, and keybinds.
 *
 * @param {object} options Module dependencies and initial states.
 * @param {import('../state/sun-state.js').default} options.sun Shared sun state.
 * @param {import('../state/redstone-lamp-state.js').default} options.lamps Shared redstone lamp state.
 * @param {import('./solar-panel.js').default} options.solarPanel Solar panel controller.
 * @param {(visible: boolean) => void} options.setRoleVisible Toggle the character visibility.
 * @param {(name: string) => void} options.applyLightDirection Apply a one-shot lighting-direction preset.
 * @param {(enabled: boolean) => void} options.setFpsReducer Toggle on-demand rendering.
 * @param {(enabled: boolean) => void} options.setShadows Toggle cast shadows.
 * @param {(visible: boolean) => void} options.setOverlayVisible Toggle the main-screen overlays.
 * @param {() => void} options.openClickGui Open the ClickGUI dialog.
 * @param {boolean} options.roleVisible Initial character visibility.
 * @param {boolean} options.fpsReducerEnabled Initial on-demand rendering state.
 * @param {boolean} options.shadowsEnabled Initial cast shadow state.
 * @param {boolean} options.overlayVisible Initial overlay visibility state.
 * @returns {object} Module registry with lookup, trigger, and subscription helpers.
 */
const createClickGuiModules = ({
    sun,
    lamps,
    solarPanel,
    setRoleVisible,
    applyLightDirection,
    setFpsReducer,
    setShadows,
    setOverlayVisible,
    openClickGui,
    roleVisible,
    fpsReducerEnabled,
    shadowsEnabled,
    overlayVisible,
}) => {
    const modules = []
    const byId = new Map()
    const listeners = new Set()

    const notify = () => {
        for (const listener of listeners) listener()
    }

    const addToggle = (id, name, description, getEnabled, setEnabled, defaultBinding) => {
        const module = { id, name, description, type: 'toggle', getEnabled, setEnabled, defaultBinding }
        modules.push(module)
        byId.set(id, module)
    }

    addToggle(
        'fps-reducer',
        'FPSReducer',
        'Renders only when the scene changes to reduce GPU and battery usage.',
        () => fpsReducerEnabled,
        enabled => {
            fpsReducerEnabled = enabled
            setFpsReducer(enabled)
        },
    )

    addToggle(
        'solar-panel',
        'SolarPanel',
        'Automatically turns the RedStoneLamp on when sunlight is dim.',
        () => solarPanel.enabled,
        enabled => solarPanel.setEnabled(enabled),
    )

    addToggle(
        'overlay',
        'Overlay',
        'Shows or hides the controls and readouts on the main interface.',
        () => overlayVisible,
        enabled => {
            overlayVisible = enabled
            setOverlayVisible(enabled)
        },
        'KeyH',
    )

    const clickGuiModule = {
        id: 'clickgui',
        name: 'ClickGUI',
        description: 'Opens the ClickGUI.',
        type: 'action',
        apply: openClickGui,
        defaultBinding: 'RShift',
    }
    modules.push(clickGuiModule)
    byId.set(clickGuiModule.id, clickGuiModule)

    addToggle(
        'sun',
        'Sun',
        'Toggles the sun light and its contribution to the scene.',
        () => sun.enabled,
        enabled => sun.setEnabled(enabled),
    )

    addToggle(
        'shadow',
        'Shadow',
        'Toggles cast shadows from the character and scene objects.',
        () => shadowsEnabled,
        enabled => {
            shadowsEnabled = enabled
            setShadows(enabled)
        },
    )

    addToggle(
        'role',
        'Role',
        'Shows or hides the character model in the viewer.',
        () => roleVisible,
        enabled => {
            roleVisible = enabled
            setRoleVisible(enabled)
        },
    )

    addToggle(
        'redstone-lamp',
        'RedStoneLamp',
        'Turns the redstone lamp on or off; manually switching it turns SolarPanel off.',
        () => lamps.lit,
        enabled => {
            solarPanel.setEnabled(false)
            lamps.setLit(enabled)
        },
    )

    for (const name of LIGHT_DIRECTIONS.keys()) {
        const module = {
            id: `light-direction:${name}`,
            name,
            description: LIGHT_DIRECTION_DESCRIPTIONS.get(name) ?? 'Applies a lighting-direction preset.',
            type: 'action',
            apply: () => applyLightDirection(name),
        }
        modules.push(module)
        byId.set(module.id, module)
    }

    const get = id => byId.get(id)

    const trigger = module => {
        if (module.type === 'toggle') module.setEnabled(!module.getEnabled())
        else module.apply()
        notify()
    }

    const setEnabled = (module, enabled) => {
        if (module.type !== 'toggle') return
        module.setEnabled(enabled)
        notify()
    }

    sun.subscribe(notify)
    lamps.subscribe(notify)
    solarPanel.subscribe(notify)

    const subscribe = listener => {
        listeners.add(listener)
        listener()
        return () => listeners.delete(listener)
    }

    return { modules, get, trigger, setEnabled, subscribe }
}

export default createClickGuiModules
