import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

// Copies each projects/<name>/build/ to public/<name>/, so the project is served at /<name>/.
// It must run after `bongo build`: a bongo build that has no record of its last one, as in CI,
// deletes every file in public/ that it did not write.

const root = join(import.meta.dirname, '..')
const projects = join(root, 'projects')

const names = existsSync(projects)
	? readdirSync(projects, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name)
	: []

for (const name of names) {
	const build = join(projects, name, 'build')

	if (!existsSync(build)) {
		console.log(`projects/${name} has no build/ folder, so it is not published`)
		continue
	}

	// bongo writes content/<name>/ to public/<name>/, and the copy below replaces that whole folder
	if (existsSync(join(root, 'content', name))) {
		throw new Error(`projects/${name} and content/${name} would both be served at /${name}/. Rename one of them.`)
	}

	const target = join(root, 'public', name)
	rmSync(target, { recursive: true, force: true })
	cpSync(build, target, { recursive: true })
	console.log(`projects/${name}/build -> public/${name}`)
}
