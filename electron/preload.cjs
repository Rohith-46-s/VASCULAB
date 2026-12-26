'use strict';

const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('vasculabDesktop', Object.freeze({
  isDesktop: true,
  platform: process.platform,
  appVersion: process.env.npm_package_version || '0.2.0',
}));
