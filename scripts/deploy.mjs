#!/usr/bin/env node
/**
 * Copy built plugin artifacts to a dev or release vault.
 * Does not run build — run `npm run build` first.
 *
 * Usage: node scripts/deploy.mjs [dev|release]
 *   (no args) — print usage
 */

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LOCAL_PROPERTIES = "local.properties";
const LOCAL_PROPERTIES_EXAMPLE = "local.properties.example";

const ARTIFACTS = [
	{ name: "main.js", required: true },
	{ name: "manifest.json", required: true },
	{ name: "styles.css", required: false },
];

const TARGETS = {
	dev: "Install plugin into the local dev vault (desktop testing)",
	release: "Install plugin into the release vault (path from local.properties)",
};

function readObsidianPluginConfig() {
	const pkgPath = join(ROOT, "package.json");
	if (!existsSync(pkgPath)) {
		console.error("package.json not found.");
		process.exit(1);
	}
	const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
	const config = pkg.obsidianPlugin;
	if (!config?.devVaultId || !config?.artifactDir) {
		console.error(
			"package.json is missing obsidianPlugin.devVaultId or obsidianPlugin.artifactDir.",
		);
		process.exit(1);
	}
	return {
		devVaultId: config.devVaultId,
		artifactDir: config.artifactDir,
	};
}

function parseLocalProperties() {
	const path = join(ROOT, LOCAL_PROPERTIES);
	if (!existsSync(path)) {
		return {};
	}
	const props = {};
	for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
		const trimmed = line.trim();
		if (trimmed.startsWith("#") || !trimmed) continue;
		const eq = trimmed.indexOf("=");
		if (eq === -1) continue;
		const key = trimmed.slice(0, eq).trim();
		const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
		if (value) {
			props[key] = value;
		}
	}
	return props;
}

function getLocalProperty(key, { required = false } = {}) {
	const props = parseLocalProperties();
	const value = props[key];
	if (!value && required) {
		console.error(
			`Missing ${LOCAL_PROPERTIES}. Copy ${LOCAL_PROPERTIES_EXAMPLE} to ${LOCAL_PROPERTIES} and set ${key}=...`,
		);
		process.exit(1);
	}
	return value;
}

function getPluginId(artifactDir) {
	const manifestPath = join(ROOT, artifactDir, "manifest.json");
	if (!existsSync(manifestPath)) {
		console.error(`manifest.json not found: ${manifestPath}`);
		console.error("Run npm run build to generate artifacts, then retry.");
		process.exit(1);
	}
	const { id } = JSON.parse(readFileSync(manifestPath, "utf8"));
	if (!id) {
		console.error("manifest.json is missing plugin id.");
		process.exit(1);
	}
	return id;
}

function getDevVaultDir(devVaultId) {
	const override = getLocalProperty("dev.vault");
	if (override) {
		return resolve(override);
	}
	return join(ROOT, `${devVaultId}-dev-vault`);
}

function getReleaseDir() {
	return resolve(getLocalProperty("release.output", { required: true }));
}

function copyArtifacts(destDir, artifactDir) {
	mkdirSync(destDir, { recursive: true });

	for (const { name, required } of ARTIFACTS) {
		const from = join(ROOT, artifactDir, name);
		if (!existsSync(from)) {
			if (required) {
				console.error(`Missing required artifact: ${join(artifactDir, name)}`);
				console.error("Run npm run build to generate artifacts, then retry.");
				process.exit(1);
			}
			continue;
		}
		const to = join(destDir, name);
		copyFileSync(from, to);
		console.log(`  ${join(artifactDir, name)} → ${to}`);
	}
}

function printUsage() {
	const { devVaultId } = readObsidianPluginConfig();
	console.log("Available deploy targets:\n");
	for (const [name, description] of Object.entries(TARGETS)) {
		console.log(`  ${name}  — ${description}`);
	}
	console.log(`\nDev vault: <repo>/${devVaultId}-dev-vault/`);
	console.log(`Release path: ${LOCAL_PROPERTIES} → release.output`);
	console.log(`\nUsage: npm run deploy:<target>`);
	console.log("Example: npm run deploy:dev");
	console.log(`\nSee ${LOCAL_PROPERTIES_EXAMPLE} for release vault configuration.`);
}

function deployDev() {
	const { devVaultId, artifactDir } = readObsidianPluginConfig();
	const vaultDir = getDevVaultDir(devVaultId);

	if (!existsSync(vaultDir)) {
		mkdirSync(vaultDir, { recursive: true });
		console.log(
			`Created ${vaultDir}. In Obsidian create a new vault and choose this folder.`,
		);
	}

	const pluginId = getPluginId(artifactDir);
	const pluginDir = join(vaultDir, ".obsidian", "plugins", pluginId);

	console.log(`Deploying to ${vaultDir} …\n`);
	copyArtifacts(pluginDir, artifactDir);

	console.log(`\nInstalled to ${pluginDir}`);
	console.log("Reload Obsidian and enable the plugin in Settings → Community plugins.");
}

function deployRelease() {
	const { artifactDir } = readObsidianPluginConfig();
	const destDir = getReleaseDir();

	console.log(`Deploying to ${destDir} …\n`);
	copyArtifacts(destDir, artifactDir);
	console.log("\nDeploy to release done.");
}

const target = process.argv[2]?.toLowerCase();

if (!target) {
	printUsage();
	process.exit(0);
}

if (!(target in TARGETS)) {
	console.error(`Unknown deploy target: ${target}\n`);
	printUsage();
	process.exit(1);
}

if (target === "dev") {
	deployDev();
} else if (target === "release") {
	deployRelease();
}
