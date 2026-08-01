// =========================================
// ATTACHMENT CACHE
// =========================================

export class AttachmentCache {

    constructor() {

        this.cache = new Map();

    }

    save(hash, document) {

        this.cache.set(hash, document);

    }

    get(hash) {

        return this.cache.get(hash);

    }

    has(hash) {

        return this.cache.has(hash);

    }

    clear() {

        this.cache.clear();

    }

}