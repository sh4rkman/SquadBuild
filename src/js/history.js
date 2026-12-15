/**
 * Undo/Redo for the map editor.
 * Keeps a stack of full map snapshots (same shape as a saved file, see
 * SquadCalc.getAppState/loadData) and pushes a new one after every discrete
 * user action (drag end, add/remove lane/cluster/flag/marker, dialog close...).
 */
export default class HistoryManager {

    constructor(app, limit = 100) {
        this.app = app;
        this.limit = limit;
        this.stack = [];
        this.index = -1;
        this.suspended = false;
    }

    /**
     * Forget all history and start a fresh baseline from the current map state.
     * Call after loading a file, loading from URL, or switching map.
     */
    reset() {
        this.stack = [];
        this.index = -1;
        this.push();
    }

    /**
     * Record the current map state as a new undoable step.
     * No-op while a restore (undo/redo) is in progress.
     */
    push() {
        if (this.suspended) return;
        const snapshot = JSON.stringify(this.app.getAppState());
        this.stack.length = this.index + 1; // drop any redo branch
        this.stack.push(snapshot);
        this.index = this.stack.length - 1;
        if (this.stack.length > this.limit) {
            this.stack.shift();
            this.index--;
        }
    }

    canUndo() {
        return this.index > 0;
    }

    canRedo() {
        return this.index < this.stack.length - 1;
    }

    undo() {
        if (!this.canUndo()) return;
        this.index--;
        this.restore(this.stack[this.index]);
    }

    redo() {
        if (!this.canRedo()) return;
        this.index++;
        this.restore(this.stack[this.index]);
    }

    restore(snapshot) {
        this.suspended = true;
        try {
            this.app.menu.clear();
            this.app.loadData(JSON.parse(snapshot));
        } finally {
            this.suspended = false;
        }
    }

}
