/**
 * Common module descriptor fields shared by toggles and actions.
 *
 * @typedef {object} ModuleDescriptorBase
 * @property {string} id Unique module id.
 * @property {string} name Display name.
 * @property {string} description Display description.
 * @property {string} [defaultBinding] Default keybind combo.
 */

/**
 * A module whose state can be read and changed.
 *
 * @typedef {ModuleDescriptorBase & {
 *     type: 'toggle',
 *     getEnabled: () => boolean,
 *     setEnabled: (enabled: boolean) => void,
 * }} ToggleModule
 */

/**
 * A module that runs a one-shot action.
 *
 * @typedef {ModuleDescriptorBase & {
 *     type: 'action',
 *     apply: () => void,
 * }} ActionModule
 */

/**
 * @typedef {ToggleModule | ActionModule} ModuleDescriptor
 */

/**
 * Registry interface consumed by keybinds, dialogs, and other UI.
 *
 * @typedef {object} ModuleRegistry
 * @property {ModuleDescriptor[]} modules Registered modules in registration order.
 * @property {(id: string) => ModuleDescriptor | undefined} get Look up a module by id.
 * @property {(module: ModuleDescriptor) => void} trigger Run an action or toggle a module.
 * @property {(module: ModuleDescriptor, enabled: boolean) => void} setEnabled Set a toggle module's state.
 * @property {(listener: () => void) => () => boolean} subscribe Listen to state changes and invoke immediately.
 * @property {() => void} notify Notify subscribers after an external state change.
 */

const registerModule = (modules, byId, module) => {
    if (!module || typeof module !== 'object') throw new TypeError('Module must be an object')
    if (typeof module.id !== 'string' || module.id.length === 0) throw new TypeError('Module id must be a non-empty string')
    if (byId.has(module.id)) throw new Error(`Duplicate module id: ${module.id}`)
    if (typeof module.name !== 'string' || module.name.length === 0) throw new TypeError(`Module ${module.id} must have a name`)
    if (typeof module.description !== 'string') throw new TypeError(`Module ${module.id} must have a description`)
    if (module.defaultBinding !== undefined && typeof module.defaultBinding !== 'string') {
        throw new TypeError(`Module ${module.id} defaultBinding must be a string`)
    }

    if (module.type === 'toggle') {
        if (typeof module.getEnabled !== 'function' || typeof module.setEnabled !== 'function') {
            throw new TypeError(`Toggle module ${module.id} must provide getEnabled and setEnabled`)
        }
    } else if (module.type === 'action') {
        if (typeof module.apply !== 'function') throw new TypeError(`Action module ${module.id} must provide apply`)
    } else {
        throw new TypeError(`Module ${module.id} has unsupported type: ${String(module.type)}`)
    }

    const registered = { ...module }
    modules.push(registered)
    byId.set(registered.id, registered)
}

/**
 * Build a registry from module definitions. Definitions are registered only while
 * this function runs, so the module set is fixed before keybinds and UI attach.
 *
 * @param {(register: (module: ModuleDescriptor) => void) => void} define Function that registers the module set.
 * @returns {ModuleRegistry} Module registry with lookup, trigger, and subscription helpers.
 */
const createModuleRegistry = define => {
    if (typeof define !== 'function') throw new TypeError('Module registry definition must be a function')

    const modules = []
    const byId = new Map()
    const listeners = new Set()

    const notify = () => {
        for (const listener of listeners) listener()
    }

    define(module => registerModule(modules, byId, module))

    const get = id => byId.get(id)

    const trigger = module => {
        if (!module) return
        if (module.type === 'toggle') module.setEnabled(!module.getEnabled())
        else module.apply()
        notify()
    }

    const setEnabled = (module, enabled) => {
        if (!module || module.type !== 'toggle') return
        module.setEnabled(enabled)
        notify()
    }

    const subscribe = listener => {
        if (typeof listener !== 'function') throw new TypeError('Module registry listener must be a function')
        listeners.add(listener)
        listener()
        return () => listeners.delete(listener)
    }

    return { modules, get, trigger, setEnabled, subscribe, notify }
}

export default createModuleRegistry
