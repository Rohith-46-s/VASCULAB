/*
 * ATTENTION: An "eval-source-map" devtool has been used.
 * This devtool is neither made for production nor for readable output files.
 * It uses "eval()" calls to create a separate source file with attached SourceMaps in the browser devtools.
 * If you are trying to read the output file, select a different devtool (https://webpack.js.org/configuration/devtool/)
 * or disable the default devtool with "devtool: false".
 * If you are looking for production-ready output files, see mode: "production" (https://webpack.js.org/configuration/mode/).
 */
/******/ (() => { // webpackBootstrap
/******/ 	"use strict";
/******/ 	var __webpack_modules__ = ({

/***/ "(ssr)/./lib/segmentation.ts":
/*!*****************************!*\
  !*** ./lib/segmentation.ts ***!
  \*****************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

eval("__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   analyzeSegmentation: () => (/* binding */ analyzeSegmentation)\n/* harmony export */ });\nfunction analyzeSegmentation(values, dims, spacingMm) {\n    const [nx, ny, nz] = dims, total = nx * ny * nz;\n    if (![\n        nx,\n        ny,\n        nz\n    ].every((n)=>Number.isInteger(n) && n > 0) || total !== values.length) throw new Error('Segmentation dimensions do not match the voxel data.');\n    if (spacingMm && spacingMm.some((n)=>!Number.isFinite(n) || n <= 0)) throw new Error('Physical voxel spacing must be positive and finite.');\n    const counts = new Map();\n    for(let i = 0; i < total; i++){\n        const v = values[i];\n        if (Number.isFinite(v) && Number.isInteger(v) && v >= 0) counts.set(v, (counts.get(v) ?? 0) + 1);\n    }\n    const calculateComponents = (connectivity)=>{\n        const seen = new Uint8Array(total), sizes = new Map();\n        let stack = new Int32Array(Math.min(total, 4096));\n        for(let start = 0; start < total; start++){\n            const label = values[start];\n            if (!Number.isFinite(label) || !Number.isInteger(label) || label <= 0 || seen[start]) continue;\n            let top = 0, size = 0;\n            stack[top++] = start;\n            seen[start] = 1;\n            while(top){\n                const index = stack[--top];\n                size++;\n                const x = index % nx, y = Math.floor(index / nx) % ny, z = Math.floor(index / (nx * ny));\n                for(let dz = -1; dz <= 1; dz++){\n                    if (z + dz < 0 || z + dz >= nz) continue;\n                    for(let dy = -1; dy <= 1; dy++){\n                        if (y + dy < 0 || y + dy >= ny) continue;\n                        for(let dx = -1; dx <= 1; dx++){\n                            if (x + dx < 0 || x + dx >= nx || dx === 0 && dy === 0 && dz === 0) continue;\n                            if (connectivity === 6 && Math.abs(dx) + Math.abs(dy) + Math.abs(dz) !== 1) continue;\n                            const next = index + dx + dy * nx + dz * nx * ny;\n                            if (!seen[next] && values[next] === label) {\n                                seen[next] = 1;\n                                if (top === stack.length) {\n                                    const expanded = new Int32Array(Math.min(total, Math.max(1, stack.length * 2)));\n                                    expanded.set(stack);\n                                    stack = expanded;\n                                }\n                                stack[top++] = next;\n                            }\n                        }\n                    }\n                }\n            }\n            const labelSizes = sizes.get(label) ?? [];\n            labelSizes.push(size);\n            sizes.set(label, labelSizes);\n        }\n        for (const value of sizes.values())value.sort((a, b)=>b - a);\n        return sizes;\n    };\n    const sizes6 = calculateComponents(6), sizes26 = calculateComponents(26);\n    const voxelMm3 = spacingMm ? spacingMm[0] * spacingMm[1] * spacingMm[2] : null;\n    return [\n        ...counts\n    ].sort((a, b)=>a[0] - b[0]).map(([label, voxelCount])=>{\n        const componentSizes6 = sizes6.get(label) ?? [], componentSizes26 = sizes26.get(label) ?? [];\n        return {\n            label,\n            voxelCount,\n            volumeMm3: voxelMm3 !== null && voxelMm3 > 0 ? voxelCount * voxelMm3 : null,\n            componentCount: componentSizes6.length,\n            componentCount26: componentSizes26.length,\n            componentSizes6,\n            componentSizes26,\n            largestComponentVoxels: componentSizes6[0] ?? 0\n        };\n    });\n}\n//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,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QkgsaUJBQWlCL0MsTUFBTTtZQUFDOEM7WUFBZ0JDO1lBQWlCSSx3QkFBdUJMLGVBQWUsQ0FBQyxFQUFFLElBQUU7UUFBQztJQUFDO0FBQ3hoQiIsInNvdXJjZXMiOlsiL2FwcC9hcHBsZXQvbGliL3NlZ21lbnRhdGlvbi50cyJdLCJzb3VyY2VzQ29udGVudCI6WyJleHBvcnQgdHlwZSBMYWJlbFN0YXRpc3RpY3M9e2xhYmVsOm51bWJlcjt2b3hlbENvdW50Om51bWJlcjt2b2x1bWVNbTM6bnVtYmVyfG51bGw7Y29tcG9uZW50Q291bnQ6bnVtYmVyO2NvbXBvbmVudENvdW50MjY6bnVtYmVyO2NvbXBvbmVudFNpemVzNjpudW1iZXJbXTtjb21wb25lbnRTaXplczI2Om51bWJlcltdO2xhcmdlc3RDb21wb25lbnRWb3hlbHM6bnVtYmVyfTtcbmV4cG9ydCBmdW5jdGlvbiBhbmFseXplU2VnbWVudGF0aW9uKHZhbHVlczpBcnJheUxpa2U8bnVtYmVyPixkaW1zOltudW1iZXIsbnVtYmVyLG51bWJlcl0sc3BhY2luZ01tOltudW1iZXIsbnVtYmVyLG51bWJlcl18bnVsbCk6TGFiZWxTdGF0aXN0aWNzW117XG4gY29uc3QgW254LG55LG56XT1kaW1zLHRvdGFsPW54Km55Km56O2lmKCFbbngsbnksbnpdLmV2ZXJ5KG49Pk51bWJlci5pc0ludGVnZXIobikmJm4+MCl8fHRvdGFsIT09dmFsdWVzLmxlbmd0aCl0aHJvdyBuZXcgRXJyb3IoJ1NlZ21lbnRhdGlvbiBkaW1lbnNpb25zIGRvIG5vdCBtYXRjaCB0aGUgdm94ZWwgZGF0YS4nKTtcbiBpZihzcGFjaW5nTW0mJnNwYWNpbmdNbS5zb21lKG49PiFOdW1iZXIuaXNGaW5pdGUobil8fG48PTApKXRocm93IG5ldyBFcnJvcignUGh5c2ljYWwgdm94ZWwgc3BhY2luZyBtdXN0IGJlIHBvc2l0aXZlIGFuZCBmaW5pdGUuJyk7XG4gY29uc3QgY291bnRzPW5ldyBNYXA8bnVtYmVyLG51bWJlcj4oKTtmb3IobGV0IGk9MDtpPHRvdGFsO2krKyl7Y29uc3Qgdj12YWx1ZXNbaV07aWYoTnVtYmVyLmlzRmluaXRlKHYpJiZOdW1iZXIuaXNJbnRlZ2VyKHYpJiZ2Pj0wKWNvdW50cy5zZXQodiwoY291bnRzLmdldCh2KT8/MCkrMSl9XG4gY29uc3QgY2FsY3VsYXRlQ29tcG9uZW50cz0oY29ubmVjdGl2aXR5OjZ8MjYpPT57Y29uc3Qgc2Vlbj1uZXcgVWludDhBcnJheSh0b3RhbCksc2l6ZXM9bmV3IE1hcDxudW1iZXIsbnVtYmVyW10+KCk7bGV0IHN0YWNrPW5ldyBJbnQzMkFycmF5KE1hdGgubWluKHRvdGFsLDQwOTYpKTtmb3IobGV0IHN0YXJ0PTA7c3RhcnQ8dG90YWw7c3RhcnQrKyl7Y29uc3QgbGFiZWw9dmFsdWVzW3N0YXJ0XTtpZighTnVtYmVyLmlzRmluaXRlKGxhYmVsKXx8IU51bWJlci5pc0ludGVnZXIobGFiZWwpfHxsYWJlbDw9MHx8c2VlbltzdGFydF0pY29udGludWU7bGV0IHRvcD0wLHNpemU9MDtzdGFja1t0b3ArK109c3RhcnQ7c2VlbltzdGFydF09MTt3aGlsZSh0b3Ape2NvbnN0IGluZGV4PXN0YWNrWy0tdG9wXTtzaXplKys7Y29uc3QgeD1pbmRleCVueCx5PU1hdGguZmxvb3IoaW5kZXgvbngpJW55LHo9TWF0aC5mbG9vcihpbmRleC8obngqbnkpKTtmb3IobGV0IGR6PS0xO2R6PD0xO2R6Kyspe2lmKCh6K2R6KTwwfHwoeitkeik+PW56KWNvbnRpbnVlO2ZvcihsZXQgZHk9LTE7ZHk8PTE7ZHkrKyl7aWYoKHkrZHkpPDB8fCh5K2R5KT49bnkpY29udGludWU7Zm9yKGxldCBkeD0tMTtkeDw9MTtkeCsrKXtpZigoeCtkeCk8MHx8KHgrZHgpPj1ueHx8KGR4PT09MCYmZHk9PT0wJiZkej09PTApKWNvbnRpbnVlO2lmKGNvbm5lY3Rpdml0eT09PTYmJk1hdGguYWJzKGR4KStNYXRoLmFicyhkeSkrTWF0aC5hYnMoZHopIT09MSljb250aW51ZTtjb25zdCBuZXh0PWluZGV4K2R4K2R5Km54K2R6Km54Km55O2lmKCFzZWVuW25leHRdJiZ2YWx1ZXNbbmV4dF09PT1sYWJlbCl7c2VlbltuZXh0XT0xO2lmKHRvcD09PXN0YWNrLmxlbmd0aCl7Y29uc3QgZXhwYW5kZWQ9bmV3IEludDMyQXJyYXkoTWF0aC5taW4odG90YWwsTWF0aC5tYXgoMSxzdGFjay5sZW5ndGgqMikpKTtleHBhbmRlZC5zZXQoc3RhY2spO3N0YWNrPWV4cGFuZGVkfXN0YWNrW3RvcCsrXT1uZXh0fX19fX1jb25zdCBsYWJlbFNpemVzPXNpemVzLmdldChsYWJlbCk/P1tdO2xhYmVsU2l6ZXMucHVzaChzaXplKTtzaXplcy5zZXQobGFiZWwsbGFiZWxTaXplcyl9Zm9yKGNvbnN0IHZhbHVlIG9mIHNpemVzLnZhbHVlcygpKXZhbHVlLnNvcnQoKGEsYik9PmItYSk7cmV0dXJuIHNpemVzfTtcbiBjb25zdCBzaXplczY9Y2FsY3VsYXRlQ29tcG9uZW50cyg2KSxzaXplczI2PWNhbGN1bGF0ZUNvbXBvbmVudHMoMjYpO2NvbnN0IHZveGVsTW0zPXNwYWNpbmdNbT9zcGFjaW5nTW1bMF0qc3BhY2luZ01tWzFdKnNwYWNpbmdNbVsyXTpudWxsO3JldHVybiBbLi4uY291bnRzXS5zb3J0KChhLGIpPT5hWzBdLWJbMF0pLm1hcCgoW2xhYmVsLHZveGVsQ291bnRdKT0+e2NvbnN0IGNvbXBvbmVudFNpemVzNj1zaXplczYuZ2V0KGxhYmVsKT8/W10sY29tcG9uZW50U2l6ZXMyNj1zaXplczI2LmdldChsYWJlbCk/P1tdO3JldHVybiB7bGFiZWwsdm94ZWxDb3VudCx2b2x1bWVNbTM6dm94ZWxNbTMhPT1udWxsJiZ2b3hlbE1tMz4wP3ZveGVsQ291bnQqdm94ZWxNbTM6bnVsbCxjb21wb25lbnRDb3VudDpjb21wb25lbnRTaXplczYubGVuZ3RoLGNvbXBvbmVudENvdW50MjY6Y29tcG9uZW50U2l6ZXMyNi5sZW5ndGgsY29tcG9uZW50U2l6ZXM2LGNvbXBvbmVudFNpemVzMjYsbGFyZ2VzdENvbXBvbmVudFZveGVsczpjb21wb25lbnRTaXplczZbMF0/PzB9fSlcbn1cbiJdLCJuYW1lcyI6WyJhbmFseXplU2VnbWVudGF0aW9uIiwidmFsdWVzIiwiZGltcyIsInNwYWNpbmdNbSIsIm54IiwibnkiLCJueiIsInRvdGFsIiwiZXZlcnkiLCJuIiwiTnVtYmVyIiwiaXNJbnRlZ2VyIiwibGVuZ3RoIiwiRXJyb3IiLCJzb21lIiwiaXNGaW5pdGUiLCJjb3VudHMiLCJNYXAiLCJpIiwidiIsInNldCIsImdldCIsImNhbGN1bGF0ZUNvbXBvbmVudHMiLCJjb25uZWN0aXZpdHkiLCJzZWVuIiwiVWludDhBcnJheSIsInNpemVzIiwic3RhY2siLCJJbnQzMkFycmF5IiwiTWF0aCIsIm1pbiIsInN0YXJ0IiwibGFiZWwiLCJ0b3AiLCJzaXplIiwiaW5kZXgiLCJ4IiwieSIsImZsb29yIiwieiIsImR6IiwiZHkiLCJkeCIsImFicyIsIm5leHQiLCJleHBhbmRlZCIsIm1heCIsImxhYmVsU2l6ZXMiLCJwdXNoIiwidmFsdWUiLCJzb3J0IiwiYSIsImIiLCJzaXplczYiLCJzaXplczI2Iiwidm94ZWxNbTMiLCJtYXAiLCJ2b3hlbENvdW50IiwiY29tcG9uZW50U2l6ZXM2IiwiY29tcG9uZW50U2l6ZXMyNiIsInZvbHVtZU1tMyIsImNvbXBvbmVudENvdW50IiwiY29tcG9uZW50Q291bnQyNiIsImxhcmdlc3RDb21wb25lbnRWb3hlbHMiXSwiaWdub3JlTGlzdCI6W10sInNvdXJjZVJvb3QiOiIifQ==\n//# sourceURL=webpack-internal:///(ssr)/./lib/segmentation.ts\n");

/***/ }),

/***/ "(ssr)/./lib/segmentation.worker.ts":
/*!************************************!*\
  !*** ./lib/segmentation.worker.ts ***!
  \************************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

eval("__webpack_require__.r(__webpack_exports__);\n/* harmony import */ var _segmentation__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! ./segmentation */ \"(ssr)/./lib/segmentation.ts\");\n\nself.onmessage = (event)=>{\n    try {\n        const { values, byteLabels, dims, spacingMm } = event.data;\n        const data = byteLabels ? new Uint8Array(values) : new Float32Array(values);\n        const result = (0,_segmentation__WEBPACK_IMPORTED_MODULE_0__.analyzeSegmentation)(data, dims, spacingMm);\n        self.postMessage({\n            ok: true,\n            result\n        });\n    } catch (error) {\n        self.postMessage({\n            ok: false,\n            error: error instanceof Error ? error.message : 'Segmentation analysis failed.'\n        });\n    }\n};\n//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiKHNzcikvLi9saWIvc2VnbWVudGF0aW9uLndvcmtlci50cyIsIm1hcHBpbmdzIjoiOztBQUFxRDtBQUNyREMsS0FBS0MsU0FBUyxHQUFDLENBQUNDO0lBQ2YsSUFBRztRQUFDLE1BQU0sRUFBQ0MsTUFBTSxFQUFDQyxVQUFVLEVBQUNDLElBQUksRUFBQ0MsU0FBUyxFQUFDLEdBQUNKLE1BQU1LLElBQUk7UUFBQyxNQUFNQSxPQUFLSCxhQUFXLElBQUlJLFdBQVdMLFVBQVEsSUFBSU0sYUFBYU47UUFBUSxNQUFNTyxTQUFPWCxrRUFBbUJBLENBQUNRLE1BQUtGLE1BQUtDO1FBQVlOLEtBQTJCVyxXQUFXLENBQUM7WUFBQ0MsSUFBRztZQUFLRjtRQUFNO0lBQUUsRUFDN08sT0FBTUcsT0FBTTtRQUFFYixLQUEyQlcsV0FBVyxDQUFDO1lBQUNDLElBQUc7WUFBTUMsT0FBTUEsaUJBQWlCQyxRQUFNRCxNQUFNRSxPQUFPLEdBQUM7UUFBK0I7SUFBRTtBQUM1SSIsInNvdXJjZXMiOlsiL2FwcC9hcHBsZXQvbGliL3NlZ21lbnRhdGlvbi53b3JrZXIudHMiXSwic291cmNlc0NvbnRlbnQiOlsiaW1wb3J0IHsgYW5hbHl6ZVNlZ21lbnRhdGlvbiB9IGZyb20gJy4vc2VnbWVudGF0aW9uJztcbnNlbGYub25tZXNzYWdlPShldmVudDpNZXNzYWdlRXZlbnQ8e3ZhbHVlczpBcnJheUJ1ZmZlcjtieXRlTGFiZWxzOmJvb2xlYW47ZGltczpbbnVtYmVyLG51bWJlcixudW1iZXJdO3NwYWNpbmdNbTpbbnVtYmVyLG51bWJlcixudW1iZXJdfG51bGx9Pik9PntcbiB0cnl7Y29uc3Qge3ZhbHVlcyxieXRlTGFiZWxzLGRpbXMsc3BhY2luZ01tfT1ldmVudC5kYXRhO2NvbnN0IGRhdGE9Ynl0ZUxhYmVscz9uZXcgVWludDhBcnJheSh2YWx1ZXMpOm5ldyBGbG9hdDMyQXJyYXkodmFsdWVzKTtjb25zdCByZXN1bHQ9YW5hbHl6ZVNlZ21lbnRhdGlvbihkYXRhLGRpbXMsc3BhY2luZ01tKTsoc2VsZiBhcyB1bmtub3duIGFzIFdvcmtlcikucG9zdE1lc3NhZ2Uoe29rOnRydWUscmVzdWx0fSl9XG4gY2F0Y2goZXJyb3IpeyhzZWxmIGFzIHVua25vd24gYXMgV29ya2VyKS5wb3N0TWVzc2FnZSh7b2s6ZmFsc2UsZXJyb3I6ZXJyb3IgaW5zdGFuY2VvZiBFcnJvcj9lcnJvci5tZXNzYWdlOidTZWdtZW50YXRpb24gYW5hbHlzaXMgZmFpbGVkLid9KX1cbn07XG4iXSwibmFtZXMiOlsiYW5hbHl6ZVNlZ21lbnRhdGlvbiIsInNlbGYiLCJvbm1lc3NhZ2UiLCJldmVudCIsInZhbHVlcyIsImJ5dGVMYWJlbHMiLCJkaW1zIiwic3BhY2luZ01tIiwiZGF0YSIsIlVpbnQ4QXJyYXkiLCJGbG9hdDMyQXJyYXkiLCJyZXN1bHQiLCJwb3N0TWVzc2FnZSIsIm9rIiwiZXJyb3IiLCJFcnJvciIsIm1lc3NhZ2UiXSwiaWdub3JlTGlzdCI6W10sInNvdXJjZVJvb3QiOiIifQ==\n//# sourceURL=webpack-internal:///(ssr)/./lib/segmentation.worker.ts\n");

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
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		var threw = true;
/******/ 		try {
/******/ 			__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 			threw = false;
/******/ 		} finally {
/******/ 			if(threw) delete __webpack_module_cache__[moduleId];
/******/ 		}
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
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
/************************************************************************/
/******/ 	
/******/ 	// startup
/******/ 	// Load entry module and return exports
/******/ 	// This entry module can't be inlined because the eval-source-map devtool is used.
/******/ 	var __webpack_exports__ = __webpack_require__("(ssr)/./lib/segmentation.worker.ts");
/******/ 	module.exports = __webpack_exports__;
/******/ 	
/******/ })()
;