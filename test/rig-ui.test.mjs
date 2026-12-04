import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import {
	THEMES,
	extractRigUi,
	createDocumentAdapter,
	parseNumberInput,
	rgbaToHex,
	hexToRgba,
} from "../src/rig-ui.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("rgbaToHex and hexToRgba round-trip (6-digit and 3-digit)", () => {
	assert.equal(rgbaToHex([0.25, 0.5, 1, 0.7]), "#4080ff");
	const rgba = hexToRgba("#4080ff", 0.7);
	assert.ok(Math.abs(rgba[0] - 0.251) < 0.01);
	assert.ok(Math.abs(rgba[1] - 0.502) < 0.01);
	assert.equal(rgba[2], 1);
	assert.equal(rgba[3], 0.7);
	assert.deepEqual(hexToRgba("#f0a", 0.5), [1, 0, 170 / 255, 0.5]);
	assert.equal(hexToRgba("not-a-hex"), null);
});

test("parseNumberInput clamps, rounds ints, handles comma decimals, and rejects garbage", () => {
	assert.equal(parseNumberInput("1.25", { min: 0, max: 4 }), 1.25);
	assert.equal(parseNumberInput("1,5", { min: 0, max: 4 }), 1.5);
	assert.equal(parseNumberInput("99", { min: 0, max: 4 }), 4);
	assert.equal(parseNumberInput("-5", { min: 0, max: 4 }), 0);
	assert.equal(parseNumberInput("3.7", { min: 0, max: 10, isInt: true }), 4);
	assert.equal(parseNumberInput("abc"), null);
	assert.equal(parseNumberInput(""), null);
});

test("THEMES lists built-in CSS theme presets", () => {
	assert.deepEqual(THEMES, ["dark", "light", "imgui", "amber"]);
	const css = fs.readFileSync(path.join(root, "src", "rig-ui.css"), "utf8");
	for (const t of THEMES) {
		assert.ok(css.includes(`[data-rui-theme="${t}"]`), `missing CSS theme ${t}`);
	}
});

test("extractRigUi normalizes raw RigWorks 2.0.0 JSON with nested groups", () => {
	const doc = {
		rig: "2.0.0",
		entities: [
			{
				id: "p1",
				components: {
					"rig.meta.named": { name: "Device" },
					"rig.ui.panel": { role: "device.lamp", order: 0, visible: true },
				},
			},
			{
				id: "g1",
				components: {
					"rig.meta.named": { name: "Color" },
					"rig.ui.group": { panel: "p1", parent: null, order: 0, orientation: "horizontal", collapsed: false },
				},
			},
			{
				id: "c1",
				components: {
					"rig.meta.named": { name: "Lamp" },
					"rig.ui.control": {
						panel: "p1",
						group: "g1",
						order: 0,
						target: "lamp",
						propertyKey: "rgba",
						type: "vec4",
						widget: "color",
					},
				},
			},
			{
				id: "a1",
				components: {
					"rig.meta.named": { name: "Send" },
					"rig.ui.action": { panel: "p1", group: null, order: 1, actionId: "espnow.send", enabled: true },
				},
			},
		],
	};
	const ui = extractRigUi(doc);
	assert.equal(ui.panels.length, 1);
	assert.equal(ui.panels[0].name, "Device");
	assert.equal(ui.groups.length, 1);
	assert.equal(ui.groups[0].orientation, "horizontal");
	assert.equal(ui.controls.length, 1);
	assert.equal(ui.controls[0].group, "g1");
	assert.equal(ui.actions.length, 1);
	assert.equal(ui.actions[0].actionId, "espnow.send");
});

test("extractRigUi passes through pre-parsed Viewer/Player state", () => {
	const parsed = { panels: [{ id: "p" }], groups: [], controls: [{ id: "c" }], actions: [] };
	const ui = extractRigUi(parsed);
	assert.equal(ui.panels.length, 1);
	assert.equal(ui.controls.length, 1);
});

test("createDocumentAdapter reads and writes component fields and fires commits", () => {
	const doc = {
		rig: "2.0.0",
		entities: [
			{
				id: "espnow",
				components: {
					"rig.io.espnow": { enabled: true, peer: "ff:ff:ff:ff:ff:ff", channel: 1, payload: "hi" },
				},
			},
		],
	};
	const commits = [];
	const actions = [];
	const adapter = createDocumentAdapter(() => doc, {
		onCommit: (_d, target, key, val) => commits.push([target, key, val]),
		onAction: (id) => actions.push(id),
	});
	assert.equal(adapter.get("espnow", "channel"), 1);
	assert.equal(adapter.set("espnow", "channel", 6), true);
	assert.equal(adapter.get("espnow", "channel"), 6);
	assert.deepEqual(commits, [["espnow", "channel", 6]]);
	adapter.action("espnow.send");
	assert.deepEqual(actions, ["espnow.send"]);
});

test("ESP32 flash budget: combined rig-ui.mjs + rig-ui.css stays under 10 KB gzipped (unminified)", () => {
	const js = fs.readFileSync(path.join(root, "src", "rig-ui.mjs"));
	const css = fs.readFileSync(path.join(root, "src", "rig-ui.css"));
	const gz = zlib.gzipSync(Buffer.concat([css, js]), { level: 9 });
	assert.ok(gz.length < 10240, `Expected < 10240 B gzipped, got ${gz.length} B`);
});
