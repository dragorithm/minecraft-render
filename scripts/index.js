import checkLicenses from './check-licenses.js'

const commands = new Map([['--check-licenses', checkLicenses]])

const main = async () => {
    const [command] = process.argv.slice(2)
    const execute = commands.get(command)

    if (!execute) {
        console.error(`Usage: node scripts/index.js ${[...commands.keys()].join(' | ')}`)
        process.exitCode = 1
        return
    }

    const result = execute()

    if (result === false) process.exitCode = 1
}

main().catch(err => {
    console.error(err.message)
    process.exitCode = 1
})
