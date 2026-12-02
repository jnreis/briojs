const originalFetch = window.fetch;
window.fetch = async (input, options = {}) => {
    const path = new URL(input, window.location.href).pathname;
    if (path === '/api/login') {
        const body = JSON.parse(options.body);
        if (body.email.endsWith('@invalid.test')) {
            return new Response(JSON.stringify({ message: 'Account disabled.' }), {
                status: 403,
                headers: { 'Content-Type': 'application/json' },
            });
        }
        return new Response(JSON.stringify({ user: body.name || body.email.split('@')[0] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
        });
    }
    return originalFetch ? originalFetch(input, options) : new Response(null, { status: 404 });
};

const session = brio.persist('brio-scenario-session', {
    user: null,
    theme: 'light',
});
const flow = brio.createStepEngine({
    initial: 'identity',
    steps: {
        identity: { next: 'billing' },
        billing: { next: 'done' },
        done: {},
    },
});
const router = brio.createRouter([
    { path: '/', component: 'workspace-home' },
    {
        path: '/setup',
        component: 'workspace-setup',
    },
    {
        path: '/accounts/:id',
        component: 'workspace-account',
        guard: to => session.user ? true : `/login?redirect=${encodeURIComponent(to.fullPath)}`,
    },
    { path: '/login', component: 'workspace-login' },
    { path: '*', component: 'workspace-missing' },
], { mode: 'hash' });

const app = brio.createApp({
    router,
    stores: { session, flow },
    state: () => ({
        menuOpen: false,
        dialogOpen: false,
        notice: '',
        selected: 0,
        closeMenu() {
            this.menuOpen = false;
        },
        select(id) {
            this.selected = Number(id);
            this.notice = `Account ${id} selected.`;
            this.dialogOpen = true;
        },
    }),
});

app.helper('$currency', value => `$${Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
})}`);

app.component('account-card', {
    template: `
        <article b-provide="{ account: $props.account }">
            <h2 b-text="$provided.account.name"></h2>
            <p><span b-text="$provided.account.id"></span> · <span b-text="$currency($provided.account.balance)"></span></p>
            <button b-on-click="$emit('selected', $props.account.id)">Inspect</button>
            <slot b-slot="{ balance: $props.account.balance }">
                <span>Default account details</span>
            </slot>
        </article>`,
});

app.component('workspace-home', {
    template: `
        <section>
            <h1>Operations home</h1>
            <button id="focus-menu" b-on-click="$ref.accountMenu.focus()">Focus menu</button>
            <button id="account-menu-ref" b-ref="accountMenu">Account actions</button>
            <p id="home-count" b-text="$data.selected"></p>
            <a href="#/accounts/42?tab=profile">Open protected account</a>
        </section>`,
});

app.component('workspace-login', {
    template: `
        <section>
            <h1>Sign in</h1>
            <form id="login-form" b-form="{ rules: {
                    name: [{ name: 'required' }],
                    email: [{ name: 'required' }, { name: 'email' }]
                }, submit: $data.login }" novalidate>
                <label b-id="'loginName'">Name
                    <input name="name" b-bind-id="$id.loginName" b-model.trim="$data.name" b-ref="nameInput">
                </label>
                <label>Email
                    <input name="email" type="email" b-model.trim="$data.email">
                </label>
                <p class="error" role="alert" b-if="$form.submitError" b-text="$form.submitError"></p>
                <p id="login-valid" b-text="$form.valid ? 'ready' : 'incomplete'"></p>
                <button type="submit" b-bind-disabled="$form.submitting" b-text="$form.submitting ? 'Signing in…' : 'Sign in'"></button>
            </form>
            <button id="focus-login-name" b-on-click="$ref.nameInput.focus()">Focus name</button>
        </section>`,
    setup() {
        return {
            name: '',
            email: '',
            async login(values) {
                try {
                    const result = await brio.http.post('/api/login', values);
                    app.stores.session.user = result.user;
                    router.navigate(router.route.query.redirect || '/accounts/42?tab=profile');
                } catch (error) {
                    throw new Error(error.status === 403 ? 'Account disabled.' : 'Unable to sign in.');
                }
            },
        };
    },
});

app.component('workspace-setup', {
    template: `
        <section>
            <h1>Team setup</h1>
            <ol>
                <li b-bind-class="{ active: $stores.flow.isActive('identity') }">Identity</li>
                <li b-bind-class="{ active: $stores.flow.isActive('billing') }">Billing</li>
                <li b-bind-class="{ active: $stores.flow.isActive('done') }">Done</li>
            </ol>
            <section b-if="$stores.flow.isActive('identity')">
                <label>Team name <input b-model.trim="$data.team" b-on-keydown.enter="$stores.flow.next()"></label>
            </section>
            <section b-else-if="$stores.flow.isActive('billing')">
                <label>Monthly budget
                    <input b-model.number="$data.budget" b-mask="'##.##'">
                </label>
            </section>
            <section b-else>
                <p id="setup-summary" b-text="$data.team + ': ' + $currency($data.budget)"></p>
            </section>
            <p id="step-name" b-text="$stores.flow.current"></p>
            <button id="step-back" b-on-click="$stores.flow.back()" b-bind-disabled="!$stores.flow.canGoBack">Back</button>
            <button id="step-next" b-on-click="$stores.flow.next()" b-bind-disabled="!$stores.flow.canGoNext">Next</button>
            <button id="step-reset" b-on-click="$stores.flow.reset()">Reset</button>
        </section>`,
    setup: () => ({ team: '', budget: 0 }),
});

app.component('workspace-account', {
    template: `
        <section>
            <h1 b-text="'Account ' + $route.params.id"></h1>
            <p id="account-tab" b-text="$route.query.tab ?? 'overview'"></p>
            <account-card b-prop-account="$data.account" b-on-selected="$data.$parent.select($event.detail)">
                <strong b-text="'Available: ' + $currency($slot.balance)"></strong>
            </account-card>
            <button id="change-query" b-on-click="$data.changeTab()">Activity</button>
            <button id="logout" b-on-click="$data.logout()">Sign out</button>
        </section>`,
    setup({ route }) {
        return {
            account: { id: Number(route.params.id), name: 'Example account', balance: 12500 },
            changeTab() {
                router.navigate(`/accounts/${route.params.id}?tab=activity`);
            },
            logout() {
                app.stores.session.user = null;
            },
        };
    },
});

app.component('workspace-missing', {
    template: `<section><h1 id="missing-route" b-text="'Missing ' + $route.path"></h1><a href="#/">Return home</a></section>`,
});

window.workspaceScenario = { app, router, flow, session };
app.mount('#workspace');
window.addEventListener('pagehide', () => app.dispose(), { once: true });
