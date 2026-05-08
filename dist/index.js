"use strict";
var edaEsbuildExportName = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/index.ts
  var src_exports = {};
  __export(src_exports, {
    about: () => about,
    activate: () => activate,
    openStudio: () => openStudio
  });

  // extension.json
  var version = "0.2.0";

  // src/index.ts
  function activate(status, arg) {
  }
  function openStudio() {
    eda.sys_IFrame.openIFrame("/iframe/index.html", 520, 760);
  }
  function about() {
    eda.sys_Dialog.showInformationMessage(
      `AI \u753BPCB Studio v${version}

\u901A\u8FC7\u5927\u6A21\u578B API \u751F\u6210\u6216\u5BFC\u5165\u56FE\u50CF\uFF0C\u518D\u8F6C\u6362\u4E3A\u5609\u7ACB\u521B EDA PCB \u56FE\u50CF\u56FE\u5143\u3002`,
      "About"
    );
  }
  return __toCommonJS(src_exports);
})();
