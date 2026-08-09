const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

function readRepoFile(relativePath) {
    return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

/**
 * Loads a browser script that declares top level `const`/`let` bindings and
 * returns the requested binding, e.g. `galleryData` from gallery-data.js.
 */
function loadDeclaration(relativePath, bindingName) {
    const source = readRepoFile(relativePath);
    return new Function(`${source}\nreturn ${bindingName};`)();
}

/** Returns the concatenated contents of every inline <script> of an HTML file. */
function extractInlineScript(relativePath) {
    const html = readRepoFile(relativePath);
    const matches = html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g);
    return Array.from(matches, (match) => match[1]).join('\n');
}

/** Returns the <body> markup of an HTML file, with all <script> tags removed. */
function extractBody(relativePath) {
    const html = readRepoFile(relativePath);
    const body = html.match(/<body[^>]*>([\s\S]*)<\/body>/);
    return (body ? body[1] : html).replace(/<script[\s\S]*?<\/script>/g, '');
}

/**
 * Runs an inline page script with `document` replaced by a proxy that captures
 * DOMContentLoaded handlers instead of registering them, so repeatedly loading the
 * same script in one jsdom instance does not stack handlers from earlier tests.
 * `returnExpression` names the bindings to hand back to the caller.
 */
function runPageScript(source, returnExpression = '{}') {
    const readyHandlers = [];
    const documentProxy = new Proxy(document, {
        get(target, property) {
            if (property === 'addEventListener') {
                return (type, handler, options) => {
                    if (type === 'DOMContentLoaded') {
                        readyHandlers.push(handler);
                    } else {
                        target.addEventListener(type, handler, options);
                    }
                };
            }
            const value = target[property];
            return typeof value === 'function' ? value.bind(target) : value;
        },
        set(target, property, value) {
            target[property] = value;
            return true;
        }
    });

    const exported = new Function(
        'document',
        `${source}\nreturn ${returnExpression};`
    )(documentProxy);

    return {
        ...exported,
        fireDomReady: () => readyHandlers.forEach((handler) => handler())
    };
}

/** Minimal stand-in for the global `bootstrap` bundle used by the gallery loaders. */
function installBootstrapStub() {
    const shown = [];
    global.bootstrap = {
        Modal: class {
            constructor(element) {
                this.element = element;
            }

            show() {
                shown.push(this.element);
            }
        }
    };
    return shown;
}

module.exports = {
    ROOT,
    readRepoFile,
    loadDeclaration,
    extractInlineScript,
    extractBody,
    runPageScript,
    installBootstrapStub
};
