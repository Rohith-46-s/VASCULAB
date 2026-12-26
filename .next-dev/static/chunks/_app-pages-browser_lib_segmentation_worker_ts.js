/*
 * ATTENTION: An "eval-source-map" devtool has been used.
 * This devtool is neither made for production nor for readable output files.
 * It uses "eval()" calls to create a separate source file with attached SourceMaps in the browser devtools.
 * If you are trying to read the output file, select a different devtool (https://webpack.js.org/configuration/devtool/)
 * or disable the default devtool with "devtool: false".
 * If you are looking for production-ready output files, see mode: "production" (https://webpack.js.org/configuration/mode/).
 */
/******/ (() => { // webpackBootstrap
/******/ 	// runtime can't be in strict mode because a global variable is assign and maybe created.
/******/ 	var __webpack_modules__ = ({

/***/ "(app-pages-browser)/./lib/segmentation.ts":
/*!*****************************!*\
  !*** ./lib/segmentation.ts ***!
  \*****************************/
/***/ ((module, __webpack_exports__, __webpack_require__) => {

"use strict";
eval(__webpack_require__.ts("__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   analyzeSegmentation: () => (/* binding */ analyzeSegmentation)\n/* harmony export */ });\nfunction analyzeSegmentation(values, dims, spacingMm) {\n    const [nx, ny, nz] = dims, total = nx * ny * nz;\n    if (![\n        nx,\n        ny,\n        nz\n    ].every((n)=>Number.isInteger(n) && n > 0) || total !== values.length) throw new Error('Segmentation dimensions do not match the voxel data.');\n    if (spacingMm && spacingMm.some((n)=>!Number.isFinite(n) || n <= 0)) throw new Error('Physical voxel spacing must be positive and finite.');\n    const counts = new Map();\n    for(let i = 0; i < total; i++){\n        const v = values[i];\n        var _counts_get;\n        if (Number.isFinite(v) && Number.isInteger(v) && v >= 0) counts.set(v, ((_counts_get = counts.get(v)) !== null && _counts_get !== void 0 ? _counts_get : 0) + 1);\n    }\n    const calculateComponents = (connectivity)=>{\n        const seen = new Uint8Array(total), sizes = new Map();\n        let stack = new Int32Array(Math.min(total, 4096));\n        for(let start = 0; start < total; start++){\n            const label = values[start];\n            if (!Number.isFinite(label) || !Number.isInteger(label) || label <= 0 || seen[start]) continue;\n            let top = 0, size = 0;\n            stack[top++] = start;\n            seen[start] = 1;\n            while(top){\n                const index = stack[--top];\n                size++;\n                const x = index % nx, y = Math.floor(index / nx) % ny, z = Math.floor(index / (nx * ny));\n                for(let dz = -1; dz <= 1; dz++){\n                    if (z + dz < 0 || z + dz >= nz) continue;\n                    for(let dy = -1; dy <= 1; dy++){\n                        if (y + dy < 0 || y + dy >= ny) continue;\n                        for(let dx = -1; dx <= 1; dx++){\n                            if (x + dx < 0 || x + dx >= nx || dx === 0 && dy === 0 && dz === 0) continue;\n                            if (connectivity === 6 && Math.abs(dx) + Math.abs(dy) + Math.abs(dz) !== 1) continue;\n                            const next = index + dx + dy * nx + dz * nx * ny;\n                            if (!seen[next] && values[next] === label) {\n                                seen[next] = 1;\n                                if (top === stack.length) {\n                                    const expanded = new Int32Array(Math.min(total, Math.max(1, stack.length * 2)));\n                                    expanded.set(stack);\n                                    stack = expanded;\n                                }\n                                stack[top++] = next;\n                            }\n                        }\n                    }\n                }\n            }\n            var _sizes_get;\n            const labelSizes = (_sizes_get = sizes.get(label)) !== null && _sizes_get !== void 0 ? _sizes_get : [];\n            labelSizes.push(size);\n            sizes.set(label, labelSizes);\n        }\n        for (const value of sizes.values())value.sort((a, b)=>b - a);\n        return sizes;\n    };\n    const sizes6 = calculateComponents(6), sizes26 = calculateComponents(26);\n    const voxelMm3 = spacingMm ? spacingMm[0] * spacingMm[1] * spacingMm[2] : null;\n    return [\n        ...counts\n    ].sort((a, b)=>a[0] - b[0]).map((param)=>{\n        let [label, voxelCount] = param;\n        var _sizes6_get, _sizes26_get;\n        const componentSizes6 = (_sizes6_get = sizes6.get(label)) !== null && _sizes6_get !== void 0 ? _sizes6_get : [], componentSizes26 = (_sizes26_get = sizes26.get(label)) !== null && _sizes26_get !== void 0 ? _sizes26_get : [];\n        var _componentSizes6_;\n        return {\n            label,\n            voxelCount,\n            volumeMm3: voxelMm3 !== null && voxelMm3 > 0 ? voxelCount * voxelMm3 : null,\n            componentCount: componentSizes6.length,\n            componentCount26: componentSizes26.length,\n            componentSizes6,\n            componentSizes26,\n            largestComponentVoxels: (_componentSizes6_ = componentSizes6[0]) !== null && _componentSizes6_ !== void 0 ? _componentSizes6_ : 0\n        };\n    });\n}\n\n\n;\n    // Wrapped in an IIFE to avoid polluting the global scope\n    ;\n    (function () {\n        var _a, _b;\n        // Legacy CSS implementations will `eval` browser code in a Node.js context\n        // to extract CSS. For backwards compatibility, we need to check we're in a\n        // browser context before continuing.\n        if (typeof self !== 'undefined' &&\n            // AMP / No-JS mode does not inject these helpers:\n            '$RefreshHelpers$' in self) {\n            // @ts-ignore __webpack_module__ is global\n            var currentExports = module.exports;\n            // @ts-ignore __webpack_module__ is global\n            var prevSignature = (_b = (_a = module.hot.data) === null || _a === void 0 ? void 0 : _a.prevSignature) !== null && _b !== void 0 ? _b : null;\n            // This cannot happen in MainTemplate because the exports mismatch between\n            // templating and execution.\n            self.$RefreshHelpers$.registerExportsForReactRefresh(currentExports, module.id);\n            // A module can be accepted automatically based on its exports, e.g. when\n            // it is a Refresh Boundary.\n            if (self.$RefreshHelpers$.isReactRefreshBoundary(currentExports)) {\n                // Save the previous exports signature on update so we can compare the boundary\n                // signatures. We avoid saving exports themselves since it causes memory leaks (https://github.com/vercel/next.js/pull/53797)\n                module.hot.dispose(function (data) {\n                    data.prevSignature =\n                        self.$RefreshHelpers$.getRefreshBoundarySignature(currentExports);\n                });\n                // Unconditionally accept an update to this module, we'll check if it's\n                // still a Refresh Boundary later.\n                // @ts-ignore importMeta is replaced in the loader\n                module.hot.accept();\n                // This field is set when the previous version of this module was a\n                // Refresh Boundary, letting us know we need to check for invalidation or\n                // enqueue an update.\n                if (prevSignature !== null) {\n                    // A boundary can become ineligible if its exports are incompatible\n                    // with the previous exports.\n                    //\n                    // For example, if you add/remove/change exports, we'll want to\n                    // re-execute the importing modules, and force those components to\n                    // re-render. Similarly, if you convert a class component to a\n                    // function, we want to invalidate the boundary.\n                    if (self.$RefreshHelpers$.shouldInvalidateReactRefreshBoundary(prevSignature, self.$RefreshHelpers$.getRefreshBoundarySignature(currentExports))) {\n                        module.hot.invalidate();\n                    }\n                    else {\n                        self.$RefreshHelpers$.scheduleUpdate();\n                    }\n                }\n            }\n            else {\n                // Since we just executed the code for the module, it's possible that the\n                // new exports made it ineligible for being a boundary.\n                // We only care about the case when we were _previously_ a boundary,\n                // because we already accepted this update (accidental side effect).\n                var isNoLongerABoundary = prevSignature !== null;\n                if (isNoLongerABoundary) {\n                    module.hot.invalidate();\n                }\n            }\n        }\n    })();\n//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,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ZUFBQUEsUUFBUWpDLEdBQUcsQ0FBQ1csb0JBQVpzQiwwQkFBQUEsZUFBb0IsRUFBRTtZQUFnT0k7UUFBL04sT0FBTztZQUFDMUI7WUFBTXlCO1lBQVdHLFdBQVVMLGFBQVcsUUFBTUEsV0FBUyxJQUFFRSxhQUFXRixXQUFTO1lBQUtNLGdCQUFlSCxnQkFBZ0I5QyxNQUFNO1lBQUNrRCxrQkFBaUJILGlCQUFpQi9DLE1BQU07WUFBQzhDO1lBQWdCQztZQUFpQkksd0JBQXVCTCxDQUFBQSxvQkFBQUEsZUFBZSxDQUFDLEVBQUUsY0FBbEJBLCtCQUFBQSxvQkFBb0I7UUFBQztJQUFDO0FBQ3hoQiIsInNvdXJjZXMiOlsiL2FwcC9hcHBsZXQvbGliL3NlZ21lbnRhdGlvbi50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJleHBvcnQgdHlwZSBMYWJlbFN0YXRpc3RpY3M9e2xhYmVsOm51bWJlcjt2b3hlbENvdW50Om51bWJlcjt2b2x1bWVNbTM6bnVtYmVyfG51bGw7Y29tcG9uZW50Q291bnQ6bnVtYmVyO2NvbXBvbmVudENvdW50MjY6bnVtYmVyO2NvbXBvbmVudFNpemVzNjpudW1iZXJbXTtjb21wb25lbnRTaXplczI2Om51bWJlcltdO2xhcmdlc3RDb21wb25lbnRWb3hlbHM6bnVtYmVyfTtcbmV4cG9ydCBmdW5jdGlvbiBhbmFseXplU2VnbWVudGF0aW9uKHZhbHVlczpBcnJheUxpa2U8bnVtYmVyPixkaW1zOltudW1iZXIsbnVtYmVyLG51bWJlcl0sc3BhY2luZ01tOltudW1iZXIsbnVtYmVyLG51bWJlcl18bnVsbCk6TGFiZWxTdGF0aXN0aWNzW117XG4gY29uc3QgW254LG55LG56XT1kaW1zLHRvdGFsPW54Km55Km56O2lmKCFbbngsbnksbnpdLmV2ZXJ5KG49Pk51bWJlci5pc0ludGVnZXIobikmJm4+MCl8fHRvdGFsIT09dmFsdWVzLmxlbmd0aCl0aHJvdyBuZXcgRXJyb3IoJ1NlZ21lbnRhdGlvbiBkaW1lbnNpb25zIGRvIG5vdCBtYXRjaCB0aGUgdm94ZWwgZGF0YS4nKTtcbiBpZihzcGFjaW5nTW0mJnNwYWNpbmdNbS5zb21lKG49PiFOdW1iZXIuaXNGaW5pdGUobil8fG48PTApKXRocm93IG5ldyBFcnJvcignUGh5c2ljYWwgdm94ZWwgc3BhY2luZyBtdXN0IGJlIHBvc2l0aXZlIGFuZCBmaW5pdGUuJyk7XG4gY29uc3QgY291bnRzPW5ldyBNYXA8bnVtYmVyLG51bWJlcj4oKTtmb3IobGV0IGk9MDtpPHRvdGFsO2krKyl7Y29uc3Qgdj12YWx1ZXNbaV07aWYoTnVtYmVyLmlzRmluaXRlKHYpJiZOdW1iZXIuaXNJbnRlZ2VyKHYpJiZ2Pj0wKWNvdW50cy5zZXQodiwoY291bnRzLmdldCh2KT8/MCkrMSl9XG4gY29uc3QgY2FsY3VsYXRlQ29tcG9uZW50cz0oY29ubmVjdGl2aXR5OjZ8MjYpPT57Y29uc3Qgc2Vlbj1uZXcgVWludDhBcnJheSh0b3RhbCksc2l6ZXM9bmV3IE1hcDxudW1iZXIsbnVtYmVyW10+KCk7bGV0IHN0YWNrPW5ldyBJbnQzMkFycmF5KE1hdGgubWluKHRvdGFsLDQwOTYpKTtmb3IobGV0IHN0YXJ0PTA7c3RhcnQ8dG90YWw7c3RhcnQrKyl7Y29uc3QgbGFiZWw9dmFsdWVzW3N0YXJ0XTtpZighTnVtYmVyLmlzRmluaXRlKGxhYmVsKXx8IU51bWJlci5pc0ludGVnZXIobGFiZWwpfHxsYWJlbDw9MHx8c2VlbltzdGFydF0pY29udGludWU7bGV0IHRvcD0wLHNpemU9MDtzdGFja1t0b3ArK109c3RhcnQ7c2VlbltzdGFydF09MTt3aGlsZSh0b3Ape2NvbnN0IGluZGV4PXN0YWNrWy0tdG9wXTtzaXplKys7Y29uc3QgeD1pbmRleCVueCx5PU1hdGguZmxvb3IoaW5kZXgvbngpJW55LHo9TWF0aC5mbG9vcihpbmRleC8obngqbnkpKTtmb3IobGV0IGR6PS0xO2R6PD0xO2R6Kyspe2lmKCh6K2R6KTwwfHwoeitkeik+PW56KWNvbnRpbnVlO2ZvcihsZXQgZHk9LTE7ZHk8PTE7ZHkrKyl7aWYoKHkrZHkpPDB8fCh5K2R5KT49bnkpY29udGludWU7Zm9yKGxldCBkeD0tMTtkeDw9MTtkeCsrKXtpZigoeCtkeCk8MHx8KHgrZHgpPj1ueHx8KGR4PT09MCYmZHk9PT0wJiZkej09PTApKWNvbnRpbnVlO2lmKGNvbm5lY3Rpdml0eT09PTYmJk1hdGguYWJzKGR4KStNYXRoLmFicyhkeSkrTWF0aC5hYnMoZHopIT09MSljb250aW51ZTtjb25zdCBuZXh0PWluZGV4K2R4K2R5Km54K2R6Km54Km55O2lmKCFzZWVuW25leHRdJiZ2YWx1ZXNbbmV4dF09PT1sYWJlbCl7c2VlbltuZXh0XT0xO2lmKHRvcD09PXN0YWNrLmxlbmd0aCl7Y29uc3QgZXhwYW5kZWQ9bmV3IEludDMyQXJyYXkoTWF0aC5taW4odG90YWwsTWF0aC5tYXgoMSxzdGFjay5sZW5ndGgqMikpKTtleHBhbmRlZC5zZXQoc3RhY2spO3N0YWNrPWV4cGFuZGVkfXN0YWNrW3RvcCsrXT1uZXh0fX19fX1jb25zdCBsYWJlbFNpemVzPXNpemVzLmdldChsYWJlbCk/P1tdO2xhYmVsU2l6ZXMucHVzaChzaXplKTtzaXplcy5zZXQobGFiZWwsbGFiZWxTaXplcyl9Zm9yKGNvbnN0IHZhbHVlIG9mIHNpemVzLnZhbHVlcygpKXZhbHVlLnNvcnQoKGEsYik9PmItYSk7cmV0dXJuIHNpemVzfTtcbiBjb25zdCBzaXplczY9Y2FsY3VsYXRlQ29tcG9uZW50cyg2KSxzaXplczI2PWNhbGN1bGF0ZUNvbXBvbmVudHMoMjYpO2NvbnN0IHZveGVsTW0zPXNwYWNpbmdNbT9zcGFjaW5nTW1bMF0qc3BhY2luZ01tWzFdKnNwYWNpbmdNbVsyXTpudWxsO3JldHVybiBbLi4uY291bnRzXS5zb3J0KChhLGIpPT5hWzBdLWJbMF0pLm1hcCgoW2xhYmVsLHZveGVsQ291bnRdKT0+e2NvbnN0IGNvbXBvbmVudFNpemVzNj1zaXplczYuZ2V0KGxhYmVsKT8/W10sY29tcG9uZW50U2l6ZXMyNj1zaXplczI2LmdldChsYWJlbCk/P1tdO3JldHVybiB7bGFiZWwsdm94ZWxDb3VudCx2b2x1bWVNbTM6dm94ZWxNbTMhPT1udWxsJiZ2b3hlbE1tMz4wP3ZveGVsQ291bnQqdm94ZWxNbTM6bnVsbCxjb21wb25lbnRDb3VudDpjb21wb25lbnRTaXplczYubGVuZ3RoLGNvbXBvbmVudENvdW50MjY6Y29tcG9uZW50U2l6ZXMyNi5sZW5ndGgsY29tcG9uZW50U2l6ZXM2LGNvbXBvbmVudFNpemVzMjYsbGFyZ2VzdENvbXBvbmVudFZveGVsczpjb21wb25lbnRTaXplczZbMF0/PzB9fSlcbn1cbiJdLCJuYW1lcyI6WyJhbmFseXplU2VnbWVudGF0aW9uIiwidmFsdWVzIiwiZGltcyIsInNwYWNpbmdNbSIsIm54IiwibnkiLCJueiIsInRvdGFsIiwiZXZlcnkiLCJuIiwiTnVtYmVyIiwiaXNJbnRlZ2VyIiwibGVuZ3RoIiwiRXJyb3IiLCJzb21lIiwiaXNGaW5pdGUiLCJjb3VudHMiLCJNYXAiLCJpIiwidiIsInNldCIsImdldCIsImNhbGN1bGF0ZUNvbXBvbmVudHMiLCJjb25uZWN0aXZpdHkiLCJzZWVuIiwiVWludDhBcnJheSIsInNpemVzIiwic3RhY2siLCJJbnQzMkFycmF5IiwiTWF0aCIsIm1pbiIsInN0YXJ0IiwibGFiZWwiLCJ0b3AiLCJzaXplIiwiaW5kZXgiLCJ4IiwieSIsImZsb29yIiwieiIsImR6IiwiZHkiLCJkeCIsImFicyIsIm5leHQiLCJleHBhbmRlZCIsIm1heCIsImxhYmVsU2l6ZXMiLCJwdXNoIiwidmFsdWUiLCJzb3J0IiwiYSIsImIiLCJzaXplczYiLCJzaXplczI2Iiwidm94ZWxNbTMiLCJtYXAiLCJ2b3hlbENvdW50IiwiY29tcG9uZW50U2l6ZXM2IiwiY29tcG9uZW50U2l6ZXMyNiIsInZvbHVtZU1tMyIsImNvbXBvbmVudENvdW50IiwiY29tcG9uZW50Q291bnQyNiIsImxhcmdlc3RDb21wb25lbnRWb3hlbHMiXSwiaWdub3JlTGlzdCI6W10sInNvdXJjZVJvb3QiOiIifQ==\n//# sourceURL=webpack-internal:///(app-pages-browser)/./lib/segmentation.ts\n"));

/***/ }),

/***/ "(app-pages-browser)/./lib/segmentation.worker.ts":
/*!************************************!*\
  !*** ./lib/segmentation.worker.ts ***!
  \************************************/
/***/ ((module, __webpack_exports__, __webpack_require__) => {

"use strict";
eval(__webpack_require__.ts("__webpack_require__.r(__webpack_exports__);\n/* harmony import */ var _segmentation__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./segmentation */ \"(app-pages-browser)/./lib/segmentation.ts\");\n\nself.onmessage = (event)=>{\n    try {\n        const { values, byteLabels, dims, spacingMm } = event.data;\n        const data = byteLabels ? new Uint8Array(values) : new Float32Array(values);\n        const result = (0,_segmentation__WEBPACK_IMPORTED_MODULE_0__.analyzeSegmentation)(data, dims, spacingMm);\n        self.postMessage({\n            ok: true,\n            result\n        });\n    } catch (error) {\n        self.postMessage({\n            ok: false,\n            error: error instanceof Error ? error.message : 'Segmentation analysis failed.'\n        });\n    }\n};\n\n\n;\n    // Wrapped in an IIFE to avoid polluting the global scope\n    ;\n    (function () {\n        var _a, _b;\n        // Legacy CSS implementations will `eval` browser code in a Node.js context\n        // to extract CSS. For backwards compatibility, we need to check we're in a\n        // browser context before continuing.\n        if (typeof self !== 'undefined' &&\n            // AMP / No-JS mode does not inject these helpers:\n            '$RefreshHelpers$' in self) {\n            // @ts-ignore __webpack_module__ is global\n            var currentExports = module.exports;\n            // @ts-ignore __webpack_module__ is global\n            var prevSignature = (_b = (_a = module.hot.data) === null || _a === void 0 ? void 0 : _a.prevSignature) !== null && _b !== void 0 ? _b : null;\n            // This cannot happen in MainTemplate because the exports mismatch between\n            // templating and execution.\n            self.$RefreshHelpers$.registerExportsForReactRefresh(currentExports, module.id);\n            // A module can be accepted automatically based on its exports, e.g. when\n            // it is a Refresh Boundary.\n            if (self.$RefreshHelpers$.isReactRefreshBoundary(currentExports)) {\n                // Save the previous exports signature on update so we can compare the boundary\n                // signatures. We avoid saving exports themselves since it causes memory leaks (https://github.com/vercel/next.js/pull/53797)\n                module.hot.dispose(function (data) {\n                    data.prevSignature =\n                        self.$RefreshHelpers$.getRefreshBoundarySignature(currentExports);\n                });\n                // Unconditionally accept an update to this module, we'll check if it's\n                // still a Refresh Boundary later.\n                // @ts-ignore importMeta is replaced in the loader\n                module.hot.accept();\n                // This field is set when the previous version of this module was a\n                // Refresh Boundary, letting us know we need to check for invalidation or\n                // enqueue an update.\n                if (prevSignature !== null) {\n                    // A boundary can become ineligible if its exports are incompatible\n                    // with the previous exports.\n                    //\n                    // For example, if you add/remove/change exports, we'll want to\n                    // re-execute the importing modules, and force those components to\n                    // re-render. Similarly, if you convert a class component to a\n                    // function, we want to invalidate the boundary.\n                    if (self.$RefreshHelpers$.shouldInvalidateReactRefreshBoundary(prevSignature, self.$RefreshHelpers$.getRefreshBoundarySignature(currentExports))) {\n                        module.hot.invalidate();\n                    }\n                    else {\n                        self.$RefreshHelpers$.scheduleUpdate();\n                    }\n                }\n            }\n            else {\n                // Since we just executed the code for the module, it's possible that the\n                // new exports made it ineligible for being a boundary.\n                // We only care about the case when we were _previously_ a boundary,\n                // because we already accepted this update (accidental side effect).\n                var isNoLongerABoundary = prevSignature !== null;\n                if (isNoLongerABoundary) {\n                    module.hot.invalidate();\n                }\n            }\n        }\n    })();\n//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiKGFwcC1wYWdlcy1icm93c2VyKS8uL2xpYi9zZWdtZW50YXRpb24ud29ya2VyLnRzIiwibWFwcGluZ3MiOiI7O0FBQXFEO0FBQ3JEQyxLQUFLQyxTQUFTLEdBQUMsQ0FBQ0M7SUFDZixJQUFHO1FBQUMsTUFBTSxFQUFDQyxNQUFNLEVBQUNDLFVBQVUsRUFBQ0MsSUFBSSxFQUFDQyxTQUFTLEVBQUMsR0FBQ0osTUFBTUssSUFBSTtRQUFDLE1BQU1BLE9BQUtILGFBQVcsSUFBSUksV0FBV0wsVUFBUSxJQUFJTSxhQUFhTjtRQUFRLE1BQU1PLFNBQU9YLGtFQUFtQkEsQ0FBQ1EsTUFBS0YsTUFBS0M7UUFBWU4sS0FBMkJXLFdBQVcsQ0FBQztZQUFDQyxJQUFHO1lBQUtGO1FBQU07SUFBRSxFQUM3TyxPQUFNRyxPQUFNO1FBQUViLEtBQTJCVyxXQUFXLENBQUM7WUFBQ0MsSUFBRztZQUFNQyxPQUFNQSxpQkFBaUJDLFFBQU1ELE1BQU1FLE9BQU8sR0FBQztRQUErQjtJQUFFO0FBQzVJIiwic291cmNlcyI6WyIvYXBwL2FwcGxldC9saWIvc2VnbWVudGF0aW9uLndvcmtlci50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgeyBhbmFseXplU2VnbWVudGF0aW9uIH0gZnJvbSAnLi9zZWdtZW50YXRpb24nO1xuc2VsZi5vbm1lc3NhZ2U9KGV2ZW50Ok1lc3NhZ2VFdmVudDx7dmFsdWVzOkFycmF5QnVmZmVyO2J5dGVMYWJlbHM6Ym9vbGVhbjtkaW1zOltudW1iZXIsbnVtYmVyLG51bWJlcl07c3BhY2luZ01tOltudW1iZXIsbnVtYmVyLG51bWJlcl18bnVsbH0+KT0+e1xuIHRyeXtjb25zdCB7dmFsdWVzLGJ5dGVMYWJlbHMsZGltcyxzcGFjaW5nTW19PWV2ZW50LmRhdGE7Y29uc3QgZGF0YT1ieXRlTGFiZWxzP25ldyBVaW50OEFycmF5KHZhbHVlcyk6bmV3IEZsb2F0MzJBcnJheSh2YWx1ZXMpO2NvbnN0IHJlc3VsdD1hbmFseXplU2VnbWVudGF0aW9uKGRhdGEsZGltcyxzcGFjaW5nTW0pOyhzZWxmIGFzIHVua25vd24gYXMgV29ya2VyKS5wb3N0TWVzc2FnZSh7b2s6dHJ1ZSxyZXN1bHR9KX1cbiBjYXRjaChlcnJvcil7KHNlbGYgYXMgdW5rbm93biBhcyBXb3JrZXIpLnBvc3RNZXNzYWdlKHtvazpmYWxzZSxlcnJvcjplcnJvciBpbnN0YW5jZW9mIEVycm9yP2Vycm9yLm1lc3NhZ2U6J1NlZ21lbnRhdGlvbiBhbmFseXNpcyBmYWlsZWQuJ30pfVxufTtcbiJdLCJuYW1lcyI6WyJhbmFseXplU2VnbWVudGF0aW9uIiwic2VsZiIsIm9ubWVzc2FnZSIsImV2ZW50IiwidmFsdWVzIiwiYnl0ZUxhYmVscyIsImRpbXMiLCJzcGFjaW5nTW0iLCJkYXRhIiwiVWludDhBcnJheSIsIkZsb2F0MzJBcnJheSIsInJlc3VsdCIsInBvc3RNZXNzYWdlIiwib2siLCJlcnJvciIsIkVycm9yIiwibWVzc2FnZSJdLCJpZ25vcmVMaXN0IjpbXSwic291cmNlUm9vdCI6IiJ9\n//# sourceURL=webpack-internal:///(app-pages-browser)/./lib/segmentation.worker.ts\n"));

/***/ })

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			if (cachedModule.error !== undefined) throw cachedModule.error;
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			id: moduleId,
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		var threw = true;
/******/ 		try {
/******/ 			var execOptions = { id: moduleId, module: module, factory: __webpack_modules__[moduleId], require: __webpack_require__ };
/******/ 			__webpack_require__.i.forEach(function(handler) { handler(execOptions); });
/******/ 			module = execOptions.module;
/******/ 			execOptions.factory.call(module.exports, module, module.exports, execOptions.require);
/******/ 			threw = false;
/******/ 		} finally {
/******/ 			if(threw) delete __webpack_module_cache__[moduleId];
/******/ 		}
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/******/ 	// expose the modules object (__webpack_modules__)
/******/ 	__webpack_require__.m = __webpack_modules__;
/******/ 	
/******/ 	// expose the module cache
/******/ 	__webpack_require__.c = __webpack_module_cache__;
/******/ 	
/******/ 	// expose the module execution interceptor
/******/ 	__webpack_require__.i = [];
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/define property getters */
/******/ 	(() => {
/******/ 		// define getter functions for harmony exports
/******/ 		__webpack_require__.d = (exports, definition) => {
/******/ 			for(var key in definition) {
/******/ 				if(__webpack_require__.o(definition, key) && !__webpack_require__.o(exports, key)) {
/******/ 					Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 				}
/******/ 			}
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/get javascript update chunk filename */
/******/ 	(() => {
/******/ 		// This function allow to reference all chunks
/******/ 		__webpack_require__.hu = (chunkId) => {
/******/ 			// return url for filenames based on template
/******/ 			return "static/webpack/" + chunkId + "." + __webpack_require__.h() + ".hot-update.js";
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/get mini-css chunk filename */
/******/ 	(() => {
/******/ 		// This function allow to reference async chunks
/******/ 		__webpack_require__.miniCssF = (chunkId) => {
/******/ 			// return url for filenames based on template
/******/ 			return undefined;
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/get update manifest filename */
/******/ 	(() => {
/******/ 		__webpack_require__.hmrF = () => ("static/webpack/" + __webpack_require__.h() + ".6cc61fa4677c6526.hot-update.json");
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/getFullHash */
/******/ 	(() => {
/******/ 		__webpack_require__.h = () => ("fbff3ec9fc4edb34")
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/hasOwnProperty shorthand */
/******/ 	(() => {
/******/ 		__webpack_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop))
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/make namespace object */
/******/ 	(() => {
/******/ 		// define __esModule on exports
/******/ 		__webpack_require__.r = (exports) => {
/******/ 			if(typeof Symbol !== 'undefined' && Symbol.toStringTag) {
/******/ 				Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
/******/ 			}
/******/ 			Object.defineProperty(exports, '__esModule', { value: true });
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/trusted types policy */
/******/ 	(() => {
/******/ 		var policy;
/******/ 		__webpack_require__.tt = () => {
/******/ 			// Create Trusted Type policy if Trusted Types are available and the policy doesn't exist yet.
/******/ 			if (policy === undefined) {
/******/ 				policy = {
/******/ 					createScript: (script) => (script),
/******/ 					createScriptURL: (url) => (url)
/******/ 				};
/******/ 				if (typeof trustedTypes !== "undefined" && trustedTypes.createPolicy) {
/******/ 					policy = trustedTypes.createPolicy("nextjs#bundler", policy);
/******/ 				}
/******/ 			}
/******/ 			return policy;
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/trusted types script */
/******/ 	(() => {
/******/ 		__webpack_require__.ts = (script) => (__webpack_require__.tt().createScript(script));
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/trusted types script url */
/******/ 	(() => {
/******/ 		__webpack_require__.tu = (url) => (__webpack_require__.tt().createScriptURL(url));
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/hot module replacement */
/******/ 	(() => {
/******/ 		var currentModuleData = {};
/******/ 		var installedModules = __webpack_require__.c;
/******/ 		
/******/ 		// module and require creation
/******/ 		var currentChildModule;
/******/ 		var currentParents = [];
/******/ 		
/******/ 		// status
/******/ 		var registeredStatusHandlers = [];
/******/ 		var currentStatus = "idle";
/******/ 		
/******/ 		// while downloading
/******/ 		var blockingPromises = 0;
/******/ 		var blockingPromisesWaiting = [];
/******/ 		
/******/ 		// The update info
/******/ 		var currentUpdateApplyHandlers;
/******/ 		var queuedInvalidatedModules;
/******/ 		
/******/ 		__webpack_require__.hmrD = currentModuleData;
/******/ 		
/******/ 		__webpack_require__.i.push(function (options) {
/******/ 			var module = options.module;
/******/ 			var require = createRequire(options.require, options.id);
/******/ 			module.hot = createModuleHotObject(options.id, module);
/******/ 			module.parents = currentParents;
/******/ 			module.children = [];
/******/ 			currentParents = [];
/******/ 			options.require = require;
/******/ 		});
/******/ 		
/******/ 		__webpack_require__.hmrC = {};
/******/ 		__webpack_require__.hmrI = {};
/******/ 		
/******/ 		function createRequire(require, moduleId) {
/******/ 			var me = installedModules[moduleId];
/******/ 			if (!me) return require;
/******/ 			var fn = function (request) {
/******/ 				if (me.hot.active) {
/******/ 					if (installedModules[request]) {
/******/ 						var parents = installedModules[request].parents;
/******/ 						if (parents.indexOf(moduleId) === -1) {
/******/ 							parents.push(moduleId);
/******/ 						}
/******/ 					} else {
/******/ 						currentParents = [moduleId];
/******/ 						currentChildModule = request;
/******/ 					}
/******/ 					if (me.children.indexOf(request) === -1) {
/******/ 						me.children.push(request);
/******/ 					}
/******/ 				} else {
/******/ 					console.warn(
/******/ 						"[HMR] unexpected require(" +
/******/ 							request +
/******/ 							") from disposed module " +
/******/ 							moduleId
/******/ 					);
/******/ 					currentParents = [];
/******/ 				}
/******/ 				return require(request);
/******/ 			};
/******/ 			var createPropertyDescriptor = function (name) {
/******/ 				return {
/******/ 					configurable: true,
/******/ 					enumerable: true,
/******/ 					get: function () {
/******/ 						return require[name];
/******/ 					},
/******/ 					set: function (value) {
/******/ 						require[name] = value;
/******/ 					}
/******/ 				};
/******/ 			};
/******/ 			for (var name in require) {
/******/ 				if (Object.prototype.hasOwnProperty.call(require, name) && name !== "e") {
/******/ 					Object.defineProperty(fn, name, createPropertyDescriptor(name));
/******/ 				}
/******/ 			}
/******/ 			fn.e = function (chunkId, fetchPriority) {
/******/ 				return trackBlockingPromise(require.e(chunkId, fetchPriority));
/******/ 			};
/******/ 			return fn;
/******/ 		}
/******/ 		
/******/ 		function createModuleHotObject(moduleId, me) {
/******/ 			var _main = currentChildModule !== moduleId;
/******/ 			var hot = {
/******/ 				// private stuff
/******/ 				_acceptedDependencies: {},
/******/ 				_acceptedErrorHandlers: {},
/******/ 				_declinedDependencies: {},
/******/ 				_selfAccepted: false,
/******/ 				_selfDeclined: false,
/******/ 				_selfInvalidated: false,
/******/ 				_disposeHandlers: [],
/******/ 				_main: _main,
/******/ 				_requireSelf: function () {
/******/ 					currentParents = me.parents.slice();
/******/ 					currentChildModule = _main ? undefined : moduleId;
/******/ 					__webpack_require__(moduleId);
/******/ 				},
/******/ 		
/******/ 				// Module API
/******/ 				active: true,
/******/ 				accept: function (dep, callback, errorHandler) {
/******/ 					if (dep === undefined) hot._selfAccepted = true;
/******/ 					else if (typeof dep === "function") hot._selfAccepted = dep;
/******/ 					else if (typeof dep === "object" && dep !== null) {
/******/ 						for (var i = 0; i < dep.length; i++) {
/******/ 							hot._acceptedDependencies[dep[i]] = callback || function () {};
/******/ 							hot._acceptedErrorHandlers[dep[i]] = errorHandler;
/******/ 						}
/******/ 					} else {
/******/ 						hot._acceptedDependencies[dep] = callback || function () {};
/******/ 						hot._acceptedErrorHandlers[dep] = errorHandler;
/******/ 					}
/******/ 				},
/******/ 				decline: function (dep) {
/******/ 					if (dep === undefined) hot._selfDeclined = true;
/******/ 					else if (typeof dep === "object" && dep !== null)
/******/ 						for (var i = 0; i < dep.length; i++)
/******/ 							hot._declinedDependencies[dep[i]] = true;
/******/ 					else hot._declinedDependencies[dep] = true;
/******/ 				},
/******/ 				dispose: function (callback) {
/******/ 					hot._disposeHandlers.push(callback);
/******/ 				},
/******/ 				addDisposeHandler: function (callback) {
/******/ 					hot._disposeHandlers.push(callback);
/******/ 				},
/******/ 				removeDisposeHandler: function (callback) {
/******/ 					var idx = hot._disposeHandlers.indexOf(callback);
/******/ 					if (idx >= 0) hot._disposeHandlers.splice(idx, 1);
/******/ 				},
/******/ 				invalidate: function () {
/******/ 					this._selfInvalidated = true;
/******/ 					switch (currentStatus) {
/******/ 						case "idle":
/******/ 							currentUpdateApplyHandlers = [];
/******/ 							Object.keys(__webpack_require__.hmrI).forEach(function (key) {
/******/ 								__webpack_require__.hmrI[key](
/******/ 									moduleId,
/******/ 									currentUpdateApplyHandlers
/******/ 								);
/******/ 							});
/******/ 							setStatus("ready");
/******/ 							break;
/******/ 						case "ready":
/******/ 							Object.keys(__webpack_require__.hmrI).forEach(function (key) {
/******/ 								__webpack_require__.hmrI[key](
/******/ 									moduleId,
/******/ 									currentUpdateApplyHandlers
/******/ 								);
/******/ 							});
/******/ 							break;
/******/ 						case "prepare":
/******/ 						case "check":
/******/ 						case "dispose":
/******/ 						case "apply":
/******/ 							(queuedInvalidatedModules = queuedInvalidatedModules || []).push(
/******/ 								moduleId
/******/ 							);
/******/ 							break;
/******/ 						default:
/******/ 							// ignore requests in error states
/******/ 							break;
/******/ 					}
/******/ 				},
/******/ 		
/******/ 				// Management API
/******/ 				check: hotCheck,
/******/ 				apply: hotApply,
/******/ 				status: function (l) {
/******/ 					if (!l) return currentStatus;
/******/ 					registeredStatusHandlers.push(l);
/******/ 				},
/******/ 				addStatusHandler: function (l) {
/******/ 					registeredStatusHandlers.push(l);
/******/ 				},
/******/ 				removeStatusHandler: function (l) {
/******/ 					var idx = registeredStatusHandlers.indexOf(l);
/******/ 					if (idx >= 0) registeredStatusHandlers.splice(idx, 1);
/******/ 				},
/******/ 		
/******/ 				// inherit from previous dispose call
/******/ 				data: currentModuleData[moduleId]
/******/ 			};
/******/ 			currentChildModule = undefined;
/******/ 			return hot;
/******/ 		}
/******/ 		
/******/ 		function setStatus(newStatus) {
/******/ 			currentStatus = newStatus;
/******/ 			var results = [];
/******/ 		
/******/ 			for (var i = 0; i < registeredStatusHandlers.length; i++)
/******/ 				results[i] = registeredStatusHandlers[i].call(null, newStatus);
/******/ 		
/******/ 			return Promise.all(results).then(function () {});
/******/ 		}
/******/ 		
/******/ 		function unblock() {
/******/ 			if (--blockingPromises === 0) {
/******/ 				setStatus("ready").then(function () {
/******/ 					if (blockingPromises === 0) {
/******/ 						var list = blockingPromisesWaiting;
/******/ 						blockingPromisesWaiting = [];
/******/ 						for (var i = 0; i < list.length; i++) {
/******/ 							list[i]();
/******/ 						}
/******/ 					}
/******/ 				});
/******/ 			}
/******/ 		}
/******/ 		
/******/ 		function trackBlockingPromise(promise) {
/******/ 			switch (currentStatus) {
/******/ 				case "ready":
/******/ 					setStatus("prepare");
/******/ 				/* fallthrough */
/******/ 				case "prepare":
/******/ 					blockingPromises++;
/******/ 					promise.then(unblock, unblock);
/******/ 					return promise;
/******/ 				default:
/******/ 					return promise;
/******/ 			}
/******/ 		}
/******/ 		
/******/ 		function waitForBlockingPromises(fn) {
/******/ 			if (blockingPromises === 0) return fn();
/******/ 			return new Promise(function (resolve) {
/******/ 				blockingPromisesWaiting.push(function () {
/******/ 					resolve(fn());
/******/ 				});
/******/ 			});
/******/ 		}
/******/ 		
/******/ 		function hotCheck(applyOnUpdate) {
/******/ 			if (currentStatus !== "idle") {
/******/ 				throw new Error("check() is only allowed in idle status");
/******/ 			}
/******/ 			return setStatus("check")
/******/ 				.then(__webpack_require__.hmrM)
/******/ 				.then(function (update) {
/******/ 					if (!update) {
/******/ 						return setStatus(applyInvalidatedModules() ? "ready" : "idle").then(
/******/ 							function () {
/******/ 								return null;
/******/ 							}
/******/ 						);
/******/ 					}
/******/ 		
/******/ 					return setStatus("prepare").then(function () {
/******/ 						var updatedModules = [];
/******/ 						currentUpdateApplyHandlers = [];
/******/ 		
/******/ 						return Promise.all(
/******/ 							Object.keys(__webpack_require__.hmrC).reduce(function (
/******/ 								promises,
/******/ 								key
/******/ 							) {
/******/ 								__webpack_require__.hmrC[key](
/******/ 									update.c,
/******/ 									update.r,
/******/ 									update.m,
/******/ 									promises,
/******/ 									currentUpdateApplyHandlers,
/******/ 									updatedModules
/******/ 								);
/******/ 								return promises;
/******/ 							}, [])
/******/ 						).then(function () {
/******/ 							return waitForBlockingPromises(function () {
/******/ 								if (applyOnUpdate) {
/******/ 									return internalApply(applyOnUpdate);
/******/ 								}
/******/ 								return setStatus("ready").then(function () {
/******/ 									return updatedModules;
/******/ 								});
/******/ 							});
/******/ 						});
/******/ 					});
/******/ 				});
/******/ 		}
/******/ 		
/******/ 		function hotApply(options) {
/******/ 			if (currentStatus !== "ready") {
/******/ 				return Promise.resolve().then(function () {
/******/ 					throw new Error(
/******/ 						"apply() is only allowed in ready status (state: " +
/******/ 							currentStatus +
/******/ 							")"
/******/ 					);
/******/ 				});
/******/ 			}
/******/ 			return internalApply(options);
/******/ 		}
/******/ 		
/******/ 		function internalApply(options) {
/******/ 			options = options || {};
/******/ 		
/******/ 			applyInvalidatedModules();
/******/ 		
/******/ 			var results = currentUpdateApplyHandlers.map(function (handler) {
/******/ 				return handler(options);
/******/ 			});
/******/ 			currentUpdateApplyHandlers = undefined;
/******/ 		
/******/ 			var errors = results
/******/ 				.map(function (r) {
/******/ 					return r.error;
/******/ 				})
/******/ 				.filter(Boolean);
/******/ 		
/******/ 			if (errors.length > 0) {
/******/ 				return setStatus("abort").then(function () {
/******/ 					throw errors[0];
/******/ 				});
/******/ 			}
/******/ 		
/******/ 			// Now in "dispose" phase
/******/ 			var disposePromise = setStatus("dispose");
/******/ 		
/******/ 			results.forEach(function (result) {
/******/ 				if (result.dispose) result.dispose();
/******/ 			});
/******/ 		
/******/ 			// Now in "apply" phase
/******/ 			var applyPromise = setStatus("apply");
/******/ 		
/******/ 			var error;
/******/ 			var reportError = function (err) {
/******/ 				if (!error) error = err;
/******/ 			};
/******/ 		
/******/ 			var outdatedModules = [];
/******/ 			results.forEach(function (result) {
/******/ 				if (result.apply) {
/******/ 					var modules = result.apply(reportError);
/******/ 					if (modules) {
/******/ 						for (var i = 0; i < modules.length; i++) {
/******/ 							outdatedModules.push(modules[i]);
/******/ 						}
/******/ 					}
/******/ 				}
/******/ 			});
/******/ 		
/******/ 			return Promise.all([disposePromise, applyPromise]).then(function () {
/******/ 				// handle errors in accept handlers and self accepted module load
/******/ 				if (error) {
/******/ 					return setStatus("fail").then(function () {
/******/ 						throw error;
/******/ 					});
/******/ 				}
/******/ 		
/******/ 				if (queuedInvalidatedModules) {
/******/ 					return internalApply(options).then(function (list) {
/******/ 						outdatedModules.forEach(function (moduleId) {
/******/ 							if (list.indexOf(moduleId) < 0) list.push(moduleId);
/******/ 						});
/******/ 						return list;
/******/ 					});
/******/ 				}
/******/ 		
/******/ 				return setStatus("idle").then(function () {
/******/ 					return outdatedModules;
/******/ 				});
/******/ 			});
/******/ 		}
/******/ 		
/******/ 		function applyInvalidatedModules() {
/******/ 			if (queuedInvalidatedModules) {
/******/ 				if (!currentUpdateApplyHandlers) currentUpdateApplyHandlers = [];
/******/ 				Object.keys(__webpack_require__.hmrI).forEach(function (key) {
/******/ 					queuedInvalidatedModules.forEach(function (moduleId) {
/******/ 						__webpack_require__.hmrI[key](
/******/ 							moduleId,
/******/ 							currentUpdateApplyHandlers
/******/ 						);
/******/ 					});
/******/ 				});
/******/ 				queuedInvalidatedModules = undefined;
/******/ 				return true;
/******/ 			}
/******/ 		}
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/publicPath */
/******/ 	(() => {
/******/ 		__webpack_require__.p = "/_next/";
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/react refresh */
/******/ 	(() => {
/******/ 		if (__webpack_require__.i) {
/******/ 		__webpack_require__.i.push((options) => {
/******/ 			const originalFactory = options.factory;
/******/ 			options.factory = (moduleObject, moduleExports, webpackRequire) => {
/******/ 				const hasRefresh = typeof self !== "undefined" && !!self.$RefreshInterceptModuleExecution$;
/******/ 				const cleanup = hasRefresh ? self.$RefreshInterceptModuleExecution$(moduleObject.id) : () => {};
/******/ 				try {
/******/ 					originalFactory.call(this, moduleObject, moduleExports, webpackRequire);
/******/ 				} finally {
/******/ 					cleanup();
/******/ 				}
/******/ 			}
/******/ 		})
/******/ 		}
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/compat */
/******/ 	
/******/ 	
/******/ 	// noop fns to prevent runtime errors during initialization
/******/ 	if (typeof self !== "undefined") {
/******/ 		self.$RefreshReg$ = function () {};
/******/ 		self.$RefreshSig$ = function () {
/******/ 			return function (type) {
/******/ 				return type;
/******/ 			};
/******/ 		};
/******/ 	}
/******/ 	
/******/ 	/* webpack/runtime/css loading */
/******/ 	(() => {
/******/ 		var createStylesheet = (chunkId, fullhref, resolve, reject) => {
/******/ 			var linkTag = document.createElement("link");
/******/ 		
/******/ 			linkTag.rel = "stylesheet";
/******/ 			linkTag.type = "text/css";
/******/ 			var onLinkComplete = (event) => {
/******/ 				// avoid mem leaks.
/******/ 				linkTag.onerror = linkTag.onload = null;
/******/ 				if (event.type === 'load') {
/******/ 					resolve();
/******/ 				} else {
/******/ 					var errorType = event && (event.type === 'load' ? 'missing' : event.type);
/******/ 					var realHref = event && event.target && event.target.href || fullhref;
/******/ 					var err = new Error("Loading CSS chunk " + chunkId + " failed.\n(" + realHref + ")");
/******/ 					err.code = "CSS_CHUNK_LOAD_FAILED";
/******/ 					err.type = errorType;
/******/ 					err.request = realHref;
/******/ 					linkTag.parentNode.removeChild(linkTag)
/******/ 					reject(err);
/******/ 				}
/******/ 			}
/******/ 			linkTag.onerror = linkTag.onload = onLinkComplete;
/******/ 			linkTag.href = fullhref;
/******/ 		
/******/ 			(function(linkTag) {
/******/ 			                if (typeof _N_E_STYLE_LOAD === 'function') {
/******/ 			                    const { href, onload, onerror } = linkTag;
/******/ 			                    _N_E_STYLE_LOAD(href.indexOf(window.location.origin) === 0 ? new URL(href).pathname : href).then(()=>onload == null ? void 0 : onload.call(linkTag, {
/******/ 			                            type: 'load'
/******/ 			                        }), ()=>onerror == null ? void 0 : onerror.call(linkTag, {}));
/******/ 			                } else {
/******/ 			                    document.head.appendChild(linkTag);
/******/ 			                }
/******/ 			            })(linkTag)
/******/ 			return linkTag;
/******/ 		};
/******/ 		var findStylesheet = (href, fullhref) => {
/******/ 			var existingLinkTags = document.getElementsByTagName("link");
/******/ 			for(var i = 0; i < existingLinkTags.length; i++) {
/******/ 				var tag = existingLinkTags[i];
/******/ 				var dataHref = tag.getAttribute("data-href") || tag.getAttribute("href");
/******/ 				if(tag.rel === "stylesheet" && (dataHref === href || dataHref === fullhref)) return tag;
/******/ 			}
/******/ 			var existingStyleTags = document.getElementsByTagName("style");
/******/ 			for(var i = 0; i < existingStyleTags.length; i++) {
/******/ 				var tag = existingStyleTags[i];
/******/ 				var dataHref = tag.getAttribute("data-href");
/******/ 				if(dataHref === href || dataHref === fullhref) return tag;
/******/ 			}
/******/ 		};
/******/ 		var loadStylesheet = (chunkId) => {
/******/ 			return new Promise((resolve, reject) => {
/******/ 				var href = __webpack_require__.miniCssF(chunkId);
/******/ 				var fullhref = __webpack_require__.p + href;
/******/ 				if(findStylesheet(href, fullhref)) return resolve();
/******/ 				createStylesheet(chunkId, fullhref, resolve, reject);
/******/ 			});
/******/ 		}
/******/ 		// no chunk loading
/******/ 		
/******/ 		var oldTags = [];
/******/ 		var newTags = [];
/******/ 		var applyHandler = (options) => {
/******/ 			return { dispose: () => {
/******/ 				for(var i = 0; i < oldTags.length; i++) {
/******/ 					var oldTag = oldTags[i];
/******/ 					if(oldTag.parentNode) oldTag.parentNode.removeChild(oldTag);
/******/ 				}
/******/ 				oldTags.length = 0;
/******/ 			}, apply: () => {
/******/ 				for(var i = 0; i < newTags.length; i++) newTags[i].rel = "stylesheet";
/******/ 				newTags.length = 0;
/******/ 			} };
/******/ 		}
/******/ 		__webpack_require__.hmrC.miniCss = (chunkIds, removedChunks, removedModules, promises, applyHandlers, updatedModulesList) => {
/******/ 			applyHandlers.push(applyHandler);
/******/ 			chunkIds.forEach((chunkId) => {
/******/ 				var href = __webpack_require__.miniCssF(chunkId);
/******/ 				var fullhref = __webpack_require__.p + href;
/******/ 				var oldTag = findStylesheet(href, fullhref);
/******/ 				if(!oldTag) return;
/******/ 				promises.push(new Promise((resolve, reject) => {
/******/ 					var tag = createStylesheet(chunkId, fullhref, () => {
/******/ 						tag.as = "style";
/******/ 						tag.rel = "preload";
/******/ 						resolve();
/******/ 					}, reject);
/******/ 					oldTags.push(oldTag);
/******/ 					newTags.push(tag);
/******/ 				}));
/******/ 			});
/******/ 		}
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/importScripts chunk loading */
/******/ 	(() => {
/******/ 		// no baseURI
/******/ 		
/******/ 		// object to store loaded chunks
/******/ 		// "1" means "already loaded"
/******/ 		var installedChunks = __webpack_require__.hmrS_importScripts = __webpack_require__.hmrS_importScripts || {
/******/ 			"_app-pages-browser_lib_segmentation_worker_ts": 1
/******/ 		};
/******/ 		
/******/ 		// no chunk install function needed
/******/ 		// no chunk loading
/******/ 		
/******/ 		function loadUpdateChunk(chunkId, updatedModulesList) {
/******/ 			var success = false;
/******/ 			self["webpackHotUpdate_N_E"] = (_, moreModules, runtime) => {
/******/ 				for(var moduleId in moreModules) {
/******/ 					if(__webpack_require__.o(moreModules, moduleId)) {
/******/ 						currentUpdate[moduleId] = moreModules[moduleId];
/******/ 						if(updatedModulesList) updatedModulesList.push(moduleId);
/******/ 					}
/******/ 				}
/******/ 				if(runtime) currentUpdateRuntime.push(runtime);
/******/ 				success = true;
/******/ 			};
/******/ 			// start update chunk loading
/******/ 			importScripts(__webpack_require__.tu(__webpack_require__.p + __webpack_require__.hu(chunkId)));
/******/ 			if(!success) throw new Error("Loading update chunk failed for unknown reason");
/******/ 		}
/******/ 		
/******/ 		var currentUpdateChunks;
/******/ 		var currentUpdate;
/******/ 		var currentUpdateRemovedChunks;
/******/ 		var currentUpdateRuntime;
/******/ 		function applyHandler(options) {
/******/ 			if (__webpack_require__.f) delete __webpack_require__.f.importScriptsHmr;
/******/ 			currentUpdateChunks = undefined;
/******/ 			function getAffectedModuleEffects(updateModuleId) {
/******/ 				var outdatedModules = [updateModuleId];
/******/ 				var outdatedDependencies = {};
/******/ 		
/******/ 				var queue = outdatedModules.map(function (id) {
/******/ 					return {
/******/ 						chain: [id],
/******/ 						id: id
/******/ 					};
/******/ 				});
/******/ 				while (queue.length > 0) {
/******/ 					var queueItem = queue.pop();
/******/ 					var moduleId = queueItem.id;
/******/ 					var chain = queueItem.chain;
/******/ 					var module = __webpack_require__.c[moduleId];
/******/ 					if (
/******/ 						!module ||
/******/ 						(module.hot._selfAccepted && !module.hot._selfInvalidated)
/******/ 					)
/******/ 						continue;
/******/ 					if (module.hot._selfDeclined) {
/******/ 						return {
/******/ 							type: "self-declined",
/******/ 							chain: chain,
/******/ 							moduleId: moduleId
/******/ 						};
/******/ 					}
/******/ 					if (module.hot._main) {
/******/ 						return {
/******/ 							type: "unaccepted",
/******/ 							chain: chain,
/******/ 							moduleId: moduleId
/******/ 						};
/******/ 					}
/******/ 					for (var i = 0; i < module.parents.length; i++) {
/******/ 						var parentId = module.parents[i];
/******/ 						var parent = __webpack_require__.c[parentId];
/******/ 						if (!parent) continue;
/******/ 						if (parent.hot._declinedDependencies[moduleId]) {
/******/ 							return {
/******/ 								type: "declined",
/******/ 								chain: chain.concat([parentId]),
/******/ 								moduleId: moduleId,
/******/ 								parentId: parentId
/******/ 							};
/******/ 						}
/******/ 						if (outdatedModules.indexOf(parentId) !== -1) continue;
/******/ 						if (parent.hot._acceptedDependencies[moduleId]) {
/******/ 							if (!outdatedDependencies[parentId])
/******/ 								outdatedDependencies[parentId] = [];
/******/ 							addAllToSet(outdatedDependencies[parentId], [moduleId]);
/******/ 							continue;
/******/ 						}
/******/ 						delete outdatedDependencies[parentId];
/******/ 						outdatedModules.push(parentId);
/******/ 						queue.push({
/******/ 							chain: chain.concat([parentId]),
/******/ 							id: parentId
/******/ 						});
/******/ 					}
/******/ 				}
/******/ 		
/******/ 				return {
/******/ 					type: "accepted",
/******/ 					moduleId: updateModuleId,
/******/ 					outdatedModules: outdatedModules,
/******/ 					outdatedDependencies: outdatedDependencies
/******/ 				};
/******/ 			}
/******/ 		
/******/ 			function addAllToSet(a, b) {
/******/ 				for (var i = 0; i < b.length; i++) {
/******/ 					var item = b[i];
/******/ 					if (a.indexOf(item) === -1) a.push(item);
/******/ 				}
/******/ 			}
/******/ 		
/******/ 			// at begin all updates modules are outdated
/******/ 			// the "outdated" status can propagate to parents if they don't accept the children
/******/ 			var outdatedDependencies = {};
/******/ 			var outdatedModules = [];
/******/ 			var appliedUpdate = {};
/******/ 		
/******/ 			var warnUnexpectedRequire = function warnUnexpectedRequire(module) {
/******/ 				console.warn(
/******/ 					"[HMR] unexpected require(" + module.id + ") to disposed module"
/******/ 				);
/******/ 			};
/******/ 		
/******/ 			for (var moduleId in currentUpdate) {
/******/ 				if (__webpack_require__.o(currentUpdate, moduleId)) {
/******/ 					var newModuleFactory = currentUpdate[moduleId];
/******/ 					/** @type {TODO} */
/******/ 					var result = newModuleFactory
/******/ 						? getAffectedModuleEffects(moduleId)
/******/ 						: {
/******/ 								type: "disposed",
/******/ 								moduleId: moduleId
/******/ 							};
/******/ 					/** @type {Error|false} */
/******/ 					var abortError = false;
/******/ 					var doApply = false;
/******/ 					var doDispose = false;
/******/ 					var chainInfo = "";
/******/ 					if (result.chain) {
/******/ 						chainInfo = "\nUpdate propagation: " + result.chain.join(" -> ");
/******/ 					}
/******/ 					switch (result.type) {
/******/ 						case "self-declined":
/******/ 							if (options.onDeclined) options.onDeclined(result);
/******/ 							if (!options.ignoreDeclined)
/******/ 								abortError = new Error(
/******/ 									"Aborted because of self decline: " +
/******/ 										result.moduleId +
/******/ 										chainInfo
/******/ 								);
/******/ 							break;
/******/ 						case "declined":
/******/ 							if (options.onDeclined) options.onDeclined(result);
/******/ 							if (!options.ignoreDeclined)
/******/ 								abortError = new Error(
/******/ 									"Aborted because of declined dependency: " +
/******/ 										result.moduleId +
/******/ 										" in " +
/******/ 										result.parentId +
/******/ 										chainInfo
/******/ 								);
/******/ 							break;
/******/ 						case "unaccepted":
/******/ 							if (options.onUnaccepted) options.onUnaccepted(result);
/******/ 							if (!options.ignoreUnaccepted)
/******/ 								abortError = new Error(
/******/ 									"Aborted because " + moduleId + " is not accepted" + chainInfo
/******/ 								);
/******/ 							break;
/******/ 						case "accepted":
/******/ 							if (options.onAccepted) options.onAccepted(result);
/******/ 							doApply = true;
/******/ 							break;
/******/ 						case "disposed":
/******/ 							if (options.onDisposed) options.onDisposed(result);
/******/ 							doDispose = true;
/******/ 							break;
/******/ 						default:
/******/ 							throw new Error("Unexception type " + result.type);
/******/ 					}
/******/ 					if (abortError) {
/******/ 						return {
/******/ 							error: abortError
/******/ 						};
/******/ 					}
/******/ 					if (doApply) {
/******/ 						appliedUpdate[moduleId] = newModuleFactory;
/******/ 						addAllToSet(outdatedModules, result.outdatedModules);
/******/ 						for (moduleId in result.outdatedDependencies) {
/******/ 							if (__webpack_require__.o(result.outdatedDependencies, moduleId)) {
/******/ 								if (!outdatedDependencies[moduleId])
/******/ 									outdatedDependencies[moduleId] = [];
/******/ 								addAllToSet(
/******/ 									outdatedDependencies[moduleId],
/******/ 									result.outdatedDependencies[moduleId]
/******/ 								);
/******/ 							}
/******/ 						}
/******/ 					}
/******/ 					if (doDispose) {
/******/ 						addAllToSet(outdatedModules, [result.moduleId]);
/******/ 						appliedUpdate[moduleId] = warnUnexpectedRequire;
/******/ 					}
/******/ 				}
/******/ 			}
/******/ 			currentUpdate = undefined;
/******/ 		
/******/ 			// Store self accepted outdated modules to require them later by the module system
/******/ 			var outdatedSelfAcceptedModules = [];
/******/ 			for (var j = 0; j < outdatedModules.length; j++) {
/******/ 				var outdatedModuleId = outdatedModules[j];
/******/ 				var module = __webpack_require__.c[outdatedModuleId];
/******/ 				if (
/******/ 					module &&
/******/ 					(module.hot._selfAccepted || module.hot._main) &&
/******/ 					// removed self-accepted modules should not be required
/******/ 					appliedUpdate[outdatedModuleId] !== warnUnexpectedRequire &&
/******/ 					// when called invalidate self-accepting is not possible
/******/ 					!module.hot._selfInvalidated
/******/ 				) {
/******/ 					outdatedSelfAcceptedModules.push({
/******/ 						module: outdatedModuleId,
/******/ 						require: module.hot._requireSelf,
/******/ 						errorHandler: module.hot._selfAccepted
/******/ 					});
/******/ 				}
/******/ 			}
/******/ 		
/******/ 			var moduleOutdatedDependencies;
/******/ 		
/******/ 			return {
/******/ 				dispose: function () {
/******/ 					currentUpdateRemovedChunks.forEach(function (chunkId) {
/******/ 						delete installedChunks[chunkId];
/******/ 					});
/******/ 					currentUpdateRemovedChunks = undefined;
/******/ 		
/******/ 					var idx;
/******/ 					var queue = outdatedModules.slice();
/******/ 					while (queue.length > 0) {
/******/ 						var moduleId = queue.pop();
/******/ 						var module = __webpack_require__.c[moduleId];
/******/ 						if (!module) continue;
/******/ 		
/******/ 						var data = {};
/******/ 		
/******/ 						// Call dispose handlers
/******/ 						var disposeHandlers = module.hot._disposeHandlers;
/******/ 						for (j = 0; j < disposeHandlers.length; j++) {
/******/ 							disposeHandlers[j].call(null, data);
/******/ 						}
/******/ 						__webpack_require__.hmrD[moduleId] = data;
/******/ 		
/******/ 						// disable module (this disables requires from this module)
/******/ 						module.hot.active = false;
/******/ 		
/******/ 						// remove module from cache
/******/ 						delete __webpack_require__.c[moduleId];
/******/ 		
/******/ 						// when disposing there is no need to call dispose handler
/******/ 						delete outdatedDependencies[moduleId];
/******/ 		
/******/ 						// remove "parents" references from all children
/******/ 						for (j = 0; j < module.children.length; j++) {
/******/ 							var child = __webpack_require__.c[module.children[j]];
/******/ 							if (!child) continue;
/******/ 							idx = child.parents.indexOf(moduleId);
/******/ 							if (idx >= 0) {
/******/ 								child.parents.splice(idx, 1);
/******/ 							}
/******/ 						}
/******/ 					}
/******/ 		
/******/ 					// remove outdated dependency from module children
/******/ 					var dependency;
/******/ 					for (var outdatedModuleId in outdatedDependencies) {
/******/ 						if (__webpack_require__.o(outdatedDependencies, outdatedModuleId)) {
/******/ 							module = __webpack_require__.c[outdatedModuleId];
/******/ 							if (module) {
/******/ 								moduleOutdatedDependencies =
/******/ 									outdatedDependencies[outdatedModuleId];
/******/ 								for (j = 0; j < moduleOutdatedDependencies.length; j++) {
/******/ 									dependency = moduleOutdatedDependencies[j];
/******/ 									idx = module.children.indexOf(dependency);
/******/ 									if (idx >= 0) module.children.splice(idx, 1);
/******/ 								}
/******/ 							}
/******/ 						}
/******/ 					}
/******/ 				},
/******/ 				apply: function (reportError) {
/******/ 					// insert new code
/******/ 					for (var updateModuleId in appliedUpdate) {
/******/ 						if (__webpack_require__.o(appliedUpdate, updateModuleId)) {
/******/ 							__webpack_require__.m[updateModuleId] = appliedUpdate[updateModuleId];
/******/ 						}
/******/ 					}
/******/ 		
/******/ 					// run new runtime modules
/******/ 					for (var i = 0; i < currentUpdateRuntime.length; i++) {
/******/ 						currentUpdateRuntime[i](__webpack_require__);
/******/ 					}
/******/ 		
/******/ 					// call accept handlers
/******/ 					for (var outdatedModuleId in outdatedDependencies) {
/******/ 						if (__webpack_require__.o(outdatedDependencies, outdatedModuleId)) {
/******/ 							var module = __webpack_require__.c[outdatedModuleId];
/******/ 							if (module) {
/******/ 								moduleOutdatedDependencies =
/******/ 									outdatedDependencies[outdatedModuleId];
/******/ 								var callbacks = [];
/******/ 								var errorHandlers = [];
/******/ 								var dependenciesForCallbacks = [];
/******/ 								for (var j = 0; j < moduleOutdatedDependencies.length; j++) {
/******/ 									var dependency = moduleOutdatedDependencies[j];
/******/ 									var acceptCallback =
/******/ 										module.hot._acceptedDependencies[dependency];
/******/ 									var errorHandler =
/******/ 										module.hot._acceptedErrorHandlers[dependency];
/******/ 									if (acceptCallback) {
/******/ 										if (callbacks.indexOf(acceptCallback) !== -1) continue;
/******/ 										callbacks.push(acceptCallback);
/******/ 										errorHandlers.push(errorHandler);
/******/ 										dependenciesForCallbacks.push(dependency);
/******/ 									}
/******/ 								}
/******/ 								for (var k = 0; k < callbacks.length; k++) {
/******/ 									try {
/******/ 										callbacks[k].call(null, moduleOutdatedDependencies);
/******/ 									} catch (err) {
/******/ 										if (typeof errorHandlers[k] === "function") {
/******/ 											try {
/******/ 												errorHandlers[k](err, {
/******/ 													moduleId: outdatedModuleId,
/******/ 													dependencyId: dependenciesForCallbacks[k]
/******/ 												});
/******/ 											} catch (err2) {
/******/ 												if (options.onErrored) {
/******/ 													options.onErrored({
/******/ 														type: "accept-error-handler-errored",
/******/ 														moduleId: outdatedModuleId,
/******/ 														dependencyId: dependenciesForCallbacks[k],
/******/ 														error: err2,
/******/ 														originalError: err
/******/ 													});
/******/ 												}
/******/ 												if (!options.ignoreErrored) {
/******/ 													reportError(err2);
/******/ 													reportError(err);
/******/ 												}
/******/ 											}
/******/ 										} else {
/******/ 											if (options.onErrored) {
/******/ 												options.onErrored({
/******/ 													type: "accept-errored",
/******/ 													moduleId: outdatedModuleId,
/******/ 													dependencyId: dependenciesForCallbacks[k],
/******/ 													error: err
/******/ 												});
/******/ 											}
/******/ 											if (!options.ignoreErrored) {
/******/ 												reportError(err);
/******/ 											}
/******/ 										}
/******/ 									}
/******/ 								}
/******/ 							}
/******/ 						}
/******/ 					}
/******/ 		
/******/ 					// Load self accepted modules
/******/ 					for (var o = 0; o < outdatedSelfAcceptedModules.length; o++) {
/******/ 						var item = outdatedSelfAcceptedModules[o];
/******/ 						var moduleId = item.module;
/******/ 						try {
/******/ 							item.require(moduleId);
/******/ 						} catch (err) {
/******/ 							if (typeof item.errorHandler === "function") {
/******/ 								try {
/******/ 									item.errorHandler(err, {
/******/ 										moduleId: moduleId,
/******/ 										module: __webpack_require__.c[moduleId]
/******/ 									});
/******/ 								} catch (err1) {
/******/ 									if (options.onErrored) {
/******/ 										options.onErrored({
/******/ 											type: "self-accept-error-handler-errored",
/******/ 											moduleId: moduleId,
/******/ 											error: err1,
/******/ 											originalError: err
/******/ 										});
/******/ 									}
/******/ 									if (!options.ignoreErrored) {
/******/ 										reportError(err1);
/******/ 										reportError(err);
/******/ 									}
/******/ 								}
/******/ 							} else {
/******/ 								if (options.onErrored) {
/******/ 									options.onErrored({
/******/ 										type: "self-accept-errored",
/******/ 										moduleId: moduleId,
/******/ 										error: err
/******/ 									});
/******/ 								}
/******/ 								if (!options.ignoreErrored) {
/******/ 									reportError(err);
/******/ 								}
/******/ 							}
/******/ 						}
/******/ 					}
/******/ 		
/******/ 					return outdatedModules;
/******/ 				}
/******/ 			};
/******/ 		}
/******/ 		__webpack_require__.hmrI.importScripts = function (moduleId, applyHandlers) {
/******/ 			if (!currentUpdate) {
/******/ 				currentUpdate = {};
/******/ 				currentUpdateRuntime = [];
/******/ 				currentUpdateRemovedChunks = [];
/******/ 				applyHandlers.push(applyHandler);
/******/ 			}
/******/ 			if (!__webpack_require__.o(currentUpdate, moduleId)) {
/******/ 				currentUpdate[moduleId] = __webpack_require__.m[moduleId];
/******/ 			}
/******/ 		};
/******/ 		__webpack_require__.hmrC.importScripts = function (
/******/ 			chunkIds,
/******/ 			removedChunks,
/******/ 			removedModules,
/******/ 			promises,
/******/ 			applyHandlers,
/******/ 			updatedModulesList
/******/ 		) {
/******/ 			applyHandlers.push(applyHandler);
/******/ 			currentUpdateChunks = {};
/******/ 			currentUpdateRemovedChunks = removedChunks;
/******/ 			currentUpdate = removedModules.reduce(function (obj, key) {
/******/ 				obj[key] = false;
/******/ 				return obj;
/******/ 			}, {});
/******/ 			currentUpdateRuntime = [];
/******/ 			chunkIds.forEach(function (chunkId) {
/******/ 				if (
/******/ 					__webpack_require__.o(installedChunks, chunkId) &&
/******/ 					installedChunks[chunkId] !== undefined
/******/ 				) {
/******/ 					promises.push(loadUpdateChunk(chunkId, updatedModulesList));
/******/ 					currentUpdateChunks[chunkId] = true;
/******/ 				} else {
/******/ 					currentUpdateChunks[chunkId] = false;
/******/ 				}
/******/ 			});
/******/ 			if (__webpack_require__.f) {
/******/ 				__webpack_require__.f.importScriptsHmr = function (chunkId, promises) {
/******/ 					if (
/******/ 						currentUpdateChunks &&
/******/ 						__webpack_require__.o(currentUpdateChunks, chunkId) &&
/******/ 						!currentUpdateChunks[chunkId]
/******/ 					) {
/******/ 						promises.push(loadUpdateChunk(chunkId));
/******/ 						currentUpdateChunks[chunkId] = true;
/******/ 					}
/******/ 				};
/******/ 			}
/******/ 		};
/******/ 		
/******/ 		__webpack_require__.hmrM = () => {
/******/ 			if (typeof fetch === "undefined") throw new Error("No browser support: need fetch API");
/******/ 			return fetch(__webpack_require__.p + __webpack_require__.hmrF()).then((response) => {
/******/ 				if(response.status === 404) return; // no update available
/******/ 				if(!response.ok) throw new Error("Failed to fetch update manifest " + response.statusText);
/******/ 				return response.json();
/******/ 			});
/******/ 		};
/******/ 	})();
/******/ 	
/************************************************************************/
/******/ 	
/******/ 	// module cache are used so entry inlining is disabled
/******/ 	// startup
/******/ 	// Load entry module and return exports
/******/ 	var __webpack_exports__ = __webpack_require__("(app-pages-browser)/./lib/segmentation.worker.ts");
/******/ 	_N_E = __webpack_exports__;
/******/ 	
/******/ })()
;