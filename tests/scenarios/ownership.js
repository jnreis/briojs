const diagnostics = {
    directiveClicks: 0,
    directiveCleanups: 0,
    pluginMounts: 0,
    pluginUnmounts: 0,
    appPluginCleanups: 0,
};

const trackedDirective = brio.defineDirective({
    name: 'b-track',
    mount(element, binding) {
        binding.effect(() => {
            element.dataset.value = String(binding.value());
        });
        binding.on(element, 'click', () => {
            diagnostics.directiveClicks++;
        });
        return () => {
            diagnostics.directiveCleanups++;
        };
    },
});

const ownershipPlugin = brio.definePlugin({
    name: 'scenario-ownership',
    directives: [trackedDirective],
    helpers: {
        $upper: value => String(value).toUpperCase(),
    },
    setup() {
        brio.onCleanup(() => {
            diagnostics.appPluginCleanups++;
        });
    },
    onMount() {
        diagnostics.pluginMounts++;
        return () => {
            diagnostics.pluginUnmounts++;
        };
    },
});

const trusted = brio.trustedHTML('<button id="hydrated-action" b-on-click="$data.count++">Hydrated action</button>');
const app = brio.createApp({
    plugins: [ownershipPlugin],
    state: () => ({
        count: 0,
        label: 'owned',
        showTemplate: true,
        scriptPulses: 0,
        inert: '<button id="inert-action" b-on-click="$data.count++">Inert action</button>',
        trusted,
    }),
});

const primary = document.querySelector('#primary');
const secondary = document.querySelector('#secondary');
const originalSecondary = secondary.innerHTML;
const primaryHandle = app.mount(primary);
let secondaryHandle = app.mount(secondary);

const externalButton = document.querySelector('#external-widget button');
externalButton.addEventListener('click', () => {
    externalButton.dataset.clicked = 'yes';
});

let programmaticInsert;
window.ownershipScenario = {
    app,
    diagnostics,
    primaryHandle,
    secondaryHandle,
    originalSecondary,
    insert() {
        programmaticInsert = app.insert('#insert-zone', 'append',
            '<button class="programmatic" b-on-click="$data.count++">Programmatic</button>');
        return programmaticInsert;
    },
    removeInsert() {
        programmaticInsert?.remove();
    },
    unmountSecondary(options) {
        secondaryHandle.unmount(options);
    },
    remountSecondary() {
        secondaryHandle = app.mount(secondary);
        window.ownershipScenario.secondaryHandle = secondaryHandle;
        return secondaryHandle;
    },
    dispose() {
        app.dispose();
    },
};
window.addEventListener('pagehide', () => app.dispose(), { once: true });
