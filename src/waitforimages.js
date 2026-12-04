;(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        // AMD. Register as an anonymous module.
        define([], factory);
    } else if (typeof exports === 'object') {
        // CommonJS / nodejs module
        module.exports = factory();
    } else {
        // Browser globals
        root.waitForImages = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {
    // Is srcset supported by this browser?
    var hasSrcset = (function (img) {
        return img.srcset && img.sizes;
    })(new Image());

    // To find `img` elements with a valid `src` attribute.
    var imgWithSrc = 'img[src]:not([src=""])';

    var noop = function () {};

    // Turn whatever was passed in into an array of elements.
    var toElements = function (target) {
        if (typeof target === 'string') {
            target = document.querySelectorAll(target);
        }

        if (!target) {
            return [];
        }

        // A single element (or the document).
        if (target.nodeType) {
            return [target];
        }

        // A NodeList, an HTMLCollection, an array or a jQuery collection.
        return Array.prototype.slice.call(target);
    };

    var matches = function (element, selector) {
        var fn = element.matches ||
            element.msMatchesSelector ||
            element.webkitMatchesSelector;

        return fn.call(element, selector);
    };

    // Waits for the images in `target` to load.
    //
    // `target` is an element, a collection of elements or a selector.
    //
    // `options` may contain:
    // - `waitForAll`: also wait for images referenced in CSS and in
    //   attributes such as `srcset`.
    // - `each`: called as each image settles, with the element as `this` and
    //   the number already loaded, the total and whether it loaded.
    // - `finished`: called once every image has settled.
    //
    // Returns a promise for a list of `{ element, src, success }`, one per
    // image. It resolves even when some images failed to load.
    var waitForImages = function (target, options) {
        options = options || {};

        var elements = toElements(target);
        var eachCallback = options.each || noop;
        var finishedCallback = options.finished || noop;
        var waitForAll = !! options.waitForAll;

        // CSS properties which may contain an image.
        var hasImageProperties = options.hasImageProperties ||
            waitForImages.hasImageProperties || [];
        // Element attributes which may contain an image.
        var hasImageAttributes = options.hasImageAttributes ||
            waitForImages.hasImageAttributes || [];
        // To match `url()` references.
        // Spec: http://www.w3.org/TR/CSS2/syndata.html#value-def-uri
        var matchUrl = /url\(\s*(['"]?)(.*?)\1\s*\)/g;

        var allImgs = [];
        var allImgsLength = 0;
        var allImgsLoaded = 0;
        var results = [];
        var resolvePromise;

        // Ensure callbacks are functions.
        if (typeof finishedCallback !== 'function' ||
            typeof eachCallback !== 'function') {
            throw new TypeError('An invalid callback was supplied.');
        }

        var promise = new Promise(function (resolve) {
            resolvePromise = resolve;
        });

        var finish = function () {
            finishedCallback.call(elements[0], allImgsLength);
            resolvePromise(results);
        };

        elements.forEach(function (root) {
            // Build a list of all imgs, dependent on what images will
            // be considered.
            if (waitForAll) {

                // Get all elements (including the original), as any one of
                // them could have a background image.
                // The root itself is skipped when it is the document.
                var all = (root.nodeType === 1 ? [root] : []).concat(
                    Array.prototype.slice.call(root.querySelectorAll('*'))
                );

                all.forEach(function (element) {
                    var style = window.getComputedStyle(element);

                    // If an `img` element, add it. But keep iterating in
                    // case it has a background image too.
                    if (matches(element, imgWithSrc) &&
                        !element.hasAttribute('srcset')) {
                        allImgs.push({
                            src: element.getAttribute('src'),
                            element: element
                        });
                    }

                    hasImageProperties.forEach(function (property) {
                        var propertyValue = style[property];
                        var match;

                        // If it doesn't contain this property, skip.
                        if (!propertyValue) {
                            return;
                        }

                        // Get all url() of this element.
                        while ((match = matchUrl.exec(propertyValue))) {
                            allImgs.push({
                                src: match[2],
                                element: element
                            });
                        }
                    });

                    hasImageAttributes.forEach(function (attribute) {
                        // If it doesn't contain this attribute, skip.
                        if (!element.getAttribute(attribute)) {
                            return;
                        }

                        allImgs.push({
                            src: element.getAttribute('src'),
                            srcset: element.getAttribute('srcset'),
                            element: element
                        });
                    });
                });
            } else {
                // For images only, the task is simpler.
                Array.prototype.forEach.call(
                    root.querySelectorAll(imgWithSrc),
                    function (element) {
                        allImgs.push({
                            src: element.src,
                            element: element
                        });
                    }
                );
            }
        });

        allImgsLength = allImgs.length;

        // If no images found, don't bother.
        if (allImgsLength === 0) {
            finish();
        }

        // Now that we've found all imgs in all elements,
        // load them and attach callbacks.
        allImgs.forEach(function (img) {

            var image = new Image();

            // Handle the image loading and error with the same callback.
            var settle = function (event) {
                var success = event.type == 'load';
                var eachArguments = [
                    allImgsLoaded,
                    allImgsLength,
                    success
                ];
                allImgsLoaded++;

                // Only one of these events will be called, so remove both.
                image.removeEventListener('load', settle);
                image.removeEventListener('error', settle);

                results.push({
                    element: img.element,
                    src: img.src,
                    success: success
                });

                eachCallback.apply(img.element, eachArguments);

                if (allImgsLoaded == allImgsLength) {
                    finish();
                }
            };

            image.addEventListener('load', settle);
            image.addEventListener('error', settle);

            if (hasSrcset && img.srcset) {
                image.srcset = img.srcset;
                image.sizes = img.sizes;
            }
            image.src = img.src;
        });

        return promise;
    };

    // CSS properties which contain references to images.
    waitForImages.hasImageProperties = [
        'backgroundImage',
        'listStyleImage',
        'borderImage',
        'borderCornerImage',
        'cursor'
    ];

    // Element attributes which contain references to images.
    waitForImages.hasImageAttributes = ['srcset'];

    return waitForImages;
}));
