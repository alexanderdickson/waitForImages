var mockImageLoading = require('./helpers/mock-image-loading');
var waitForImages = require('../src/waitforimages');

var images;
var fixture;
var container;

var append = function (parent, tagName, attributes) {
    var element = document.createElement(tagName);

    Object.keys(attributes || {}).forEach(function (name) {
        element.setAttribute(name, attributes[name]);
    });

    parent.appendChild(element);

    return element;
};

beforeEach(function () {
    images = mockImageLoading.install();
    fixture = append(document.body, 'div', { id: 'fixture' });

    // Two `img` elements, a `div` with a background image, an element with a
    // `srcset`, and a background image on the container itself.
    container = append(fixture, 'div', { 'class': 'container' });
    container.style.backgroundImage = 'url(http://example.test/container.png)';
    append(container, 'img', { src: 'http://example.test/one.png' });
    append(container, 'img', { src: 'http://example.test/two.png' });
    append(container, 'div').style.backgroundImage =
        'url("http://example.test/background.png")';
    append(container, 'div', { srcset: 'http://example.test/srcset.png 2x' });
    append(container, 'img');
    append(container, 'img', { src: '' });
});

afterEach(function () {
    fixture.remove();
    images.restore();
});

describe('Without jQuery', function () {

    test('jQuery is not available to the core', function () {
        expect(function () {
            require('jquery');
        }).toThrow('The core must not load jQuery.');
        expect(window.jQuery).toBeUndefined();
    });

});

describe('Arguments', function () {

    test('accepts an element', function () {
        return waitForImages(container).then(function (results) {
            expect(results).toHaveLength(2);
        });
    });

    test('accepts a selector', function () {
        return waitForImages('.container').then(function (results) {
            expect(results).toHaveLength(2);
        });
    });

    test('accepts a NodeList', function () {
        return waitForImages(document.querySelectorAll('.container')).then(function (results) {
            expect(results).toHaveLength(2);
        });
    });

    test('accepts an array of elements', function () {
        var second = append(fixture, 'div');
        append(second, 'img', { src: 'http://example.test/three.png' });

        return waitForImages([container, second]).then(function (results) {
            expect(results).toHaveLength(3);
        });
    });

    test('accepts the document when waiting for all images', function () {
        return waitForImages(document, { waitForAll: true }).then(function (results) {
            expect(results).toHaveLength(5);
        });
    });

    test('resolves with nothing to wait for when nothing matches', function () {
        return waitForImages('.does-not-exist').then(function (results) {
            expect(results).toEqual([]);
        });
    });

    test('callbacks must be functions', function () {
        expect(function () {
            waitForImages(container, { each: 'string' });
        }).toThrow(TypeError);

        expect(function () {
            waitForImages(container, { finished: 'string' });
        }).toThrow(TypeError);
    });

});

describe('Img elements', function () {

    test('resolves with one result per image with a src', function () {
        return waitForImages(container).then(function (results) {
            expect(results).toEqual([
                { element: container.children[0], src: 'http://example.test/one.png', success: true },
                { element: container.children[1], src: 'http://example.test/two.png', success: true }
            ]);
        });
    });

    test('only loads the images it is waiting for', function () {
        return waitForImages(container).then(function () {
            expect(images.requested).toEqual([
                'http://example.test/one.png',
                'http://example.test/two.png'
            ]);
        });
    });

    test('each is called per image, with the element as `this`', function () {
        var calls = [];

        return waitForImages(container, {
            each: function (loaded, count, success) {
                calls.push([this, loaded, count, success]);
            }
        }).then(function () {
            expect(calls).toEqual([
                [container.children[0], 0, 2, true],
                [container.children[1], 1, 2, true]
            ]);
        });
    });

    test('finished is called once, after every each', function () {
        var each = jest.fn();
        var finished = jest.fn(function () {
            expect(each).toHaveBeenCalledTimes(2);
        });

        return waitForImages(container, {
            each: each,
            finished: finished
        }).then(function () {
            expect(finished).toHaveBeenCalledTimes(1);
            expect(finished.mock.contexts[0]).toBe(container);
        });
    });

    test('finished is called straight away when there are no images', function () {
        var finished = jest.fn();

        waitForImages(append(fixture, 'div'), { finished: finished });

        expect(finished).toHaveBeenCalledTimes(1);
    });

    test('resolves, reporting the failure, when an image fails to load', function () {
        var holder = append(fixture, 'div');
        append(holder, 'img', { src: 'http://example.test/ok.png' });
        append(holder, 'img', { src: 'http://example.test/broken.png' });

        return waitForImages(holder).then(function (results) {
            expect(results.map(function (result) {
                return result.success;
            })).toEqual([true, false]);
        });
    });

});

describe('Img elements, elements with CSS backgrounds & elements with attributes', function () {

    test('finds images in CSS and attributes, including on the element itself', function () {
        return waitForImages(container, { waitForAll: true }).then(function (results) {
            expect(results.map(function (result) {
                return result.element;
            })).toEqual([
                container,
                container.children[0],
                container.children[1],
                container.children[2],
                container.children[3]
            ]);
            expect(results[0].src).toBe('http://example.test/container.png');
            expect(results[3].src).toBe('http://example.test/background.png');
        });
    });

    test('the CSS properties to look at can be changed per call', function () {
        return waitForImages(container, {
            waitForAll: true,
            hasImageProperties: []
        }).then(function (results) {
            expect(results).toHaveLength(3);
        });
    });

    test('the CSS properties to look at can be changed for every call', function () {
        var original = waitForImages.hasImageProperties;
        waitForImages.hasImageProperties = [];

        return waitForImages(container, { waitForAll: true }).then(function (results) {
            waitForImages.hasImageProperties = original;
            expect(results).toHaveLength(3);
        });
    });

});
