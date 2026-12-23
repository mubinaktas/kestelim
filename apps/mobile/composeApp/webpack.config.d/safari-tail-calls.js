// Safari 27.2 turns 0 and 1 into NaN when JavaScript tail-calls into wasm (WebKit 329421, CMP-10986): the page stays
// white without an error. Skiko's wrappers are such calls; a call inside `try` is not a tail call. Remove with Safari 27.3.
;(function () {
    const fs = require('fs'), path = require('path'), os = require('os');
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kestelim-')), 'skiko-loader.js');
    fs.writeFileSync(file, `module.exports = function (source) {
        let n = 0;
        const out = source.replace(/^export let (\\w+) = \\(\\.\\.\\.a\\) => (\\(\\1 = loadedWasm\\._\\["\\1"\\]\\)\\(\\.\\.\\.a\\));?$/gm,
            (_, name, call) => { n++; return 'export let ' + name + ' = (...a) => { try { return ' + call + ' } catch (e) { throw e } }'; });
        if (n < 100 || /=> \\(\\w+ = loadedWasm/.test(out)) throw new Error('Skiko has new wrappers: ' + n + ' rewritten; see webpack.config.d/safari-tail-calls.js');
        return out;
    };`);
    config.module.rules.push({ test: /skiko\.mjs$/, use: [file] });
})();
