// jsdom doesn't fetch images, so `load` and `error` never fire by themselves.
// This makes every `img` settle shortly after its `src` is assigned: URLs
// containing "broken" fire `error`, everything else fires `load`.

var BROKEN = /broken/;

function install() {
    var proto = window.HTMLImageElement.prototype;
    var original = Object.getOwnPropertyDescriptor(proto, 'src');
    var requested = [];

    Object.defineProperty(proto, 'src', {
        configurable: true,
        enumerable: true,
        get: function () {
            return original.get.call(this);
        },
        set: function (value) {
            var image = this;
            original.set.call(image, value);
            requested.push(String(value));
            setTimeout(function () {
                var type = BROKEN.test(value) ? 'error' : 'load';
                image.dispatchEvent(new window.Event(type));
            }, 0);
        }
    });

    return {
        // Every URL assigned to an image's `src` since install().
        requested: requested,
        restore: function () {
            Object.defineProperty(proto, 'src', original);
        }
    };
}

module.exports = { install: install };
