const rows = brio.state({
    items: [
        { id: 'a', title: 'Alpha', priority: 3, complete: false, visible: true },
        { id: 'b', title: 'Beta', priority: 2, complete: false, visible: true },
        { id: 'c', title: 'Gamma', priority: 5, complete: true, visible: true },
    ],
});
const pulse = brio.signal(0);
const selectedTotal = brio.computed(() =>
    rows.items.filter(item => item.complete).reduce((total, item) => total + item.priority, 0));

let feedMode = 'ok';
let feedRequests = 0;
const network = {
    async load() {
        feedRequests++;
        await new Promise(resolve => setTimeout(resolve, 10));
        if (feedMode === 'fail') throw new Error('Feed unavailable.');
        if (feedMode === 'empty') return [];
        return [{ id: feedRequests, text: `Update ${feedRequests}` }];
    },
};

const app = brio.createApp({
    stores: { rows, pulse, selectedTotal },
    state: () => ({
        filter: '',
        viewport: 0,
        mutations: 0,
        removed: 0,
        attributes: 0,
        textChanges: 0,
        intersections: 0,
        exits: 0,
        selected: '',
        effectRuns: 0,
        showHidden: true,
        showDetached: true,
        hiddenDraft: 'keep hidden',
        detachedDraft: 'keep detached',
        recordEffect() {
            this.effectRuns++;
            document.title = `Live board ${this.visibleItems().length}`;
        },
        visibleItems() {
            const query = this.filter.toLowerCase();
            return rows.items.filter(item => item.visible &&
                (!query || item.title.toLowerCase().includes(query)));
        },
        add() {
            const id = `item-${rows.items.length + 1}`;
            rows.items.push({ id, title: `Item ${rows.items.length + 1}`, priority: 1, complete: false, visible: true });
        },
        reverse() {
            rows.items.reverse();
        },
        completeVisible() {
            brio.batch(() => {
                for (const item of this.visibleItems()) item.complete = true;
            });
        },
        select(id) {
            this.selected = id;
        },
    }),
});

app.component('live-row', {
    template: `
        <article b-bind-data-complete="$props.item.complete">
            <button class="row-select" b-on-click="$emit('selected', $props.item.id)"
                    b-text="$props.item.title"></button>
            <span b-text="$props.item.priority"></span>
            <button class="row-hide" b-on-click="$props.item.visible = false">Hide</button>
            <label>
                <input type="checkbox" b-model="$props.item.complete">
                complete
            </label>
        </article>`,
});

app.component('feed-card', {
    template: `
        <section aria-label="Feed">
            <h2>Live feed</h2>
            <p b-if="$data.feed.loading.value">Loading…</p>
            <p id="feed-error" role="alert" b-else-if="$data.feed.error.value"
               b-text="$data.feed.error.value.message"></p>
            <template b-else b-template>
                <p b-if="!($data.feed.data.value ?? []).length">No updates</p>
                <ul b-else id="feed-items">
                    <li b-for="entry in ($data.feed.data.value ?? [])" b-key="$for.entry.id"
                        b-text="$for.entry.text"></li>
                </ul>
            </template>
            <button id="feed-retry" b-on-click="$data.feed.refetch()">Refresh feed</button>
        </section>`,
    setup() {
        const feed = brio.resource(() => network.load());
        brio.onCleanup(() => feed.dispose());
        return { feed };
    },
});

window.boardScenario = {
    app,
    rows,
    pulse,
    failFeed() {
        feedMode = 'fail';
    },
    emptyFeed() {
        feedMode = 'empty';
    },
    resumeFeed() {
        feedMode = 'ok';
    },
    get feedRequests() {
        return feedRequests;
    },
};

app.mount('#board');
window.addEventListener('pagehide', () => app.dispose(), { once: true });
