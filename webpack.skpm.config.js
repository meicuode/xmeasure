/**
 * skpm build hook — extends @skpm/builder's webpack (v4) config.
 * - Adds TypeScript support via babel preset (type-checking is `npm run typecheck`).
 * - Adds html/css extraction for the webview resources (panel/settings UI),
 *   mirroring the official skpm `with-webview` template setup.
 */
module.exports = function (config, entry) {
  // Plugin command bundles run inside Sketch's JavaScriptCore — no node shims.
  config.node = entry.isPluginCommand ? false : { setImmediate: false };

  config.resolve = config.resolve || {};
  config.resolve.extensions = ['.ts', '.js', '.json'].concat(
    config.resolve.extensions || []
  );

  config.module.rules.push({
    test: /\.ts$/,
    exclude: /node_modules/,
    use: {
      loader: 'babel-loader',
      options: {
        // preset-env downlevels ES2020+ syntax (?? / ?.) that webpack 4's
        // parser cannot read; no core-js polyfills are injected.
        presets: [
          [
            require.resolve('@babel/preset-env'),
            { targets: { safari: '12' }, modules: 'commonjs' },
          ],
          require.resolve('@babel/preset-typescript'),
        ],
      },
    },
  });

  config.module.rules.push({
    test: /\.html$/,
    use: [
      { loader: '@skpm/extract-loader' },
      {
        loader: 'html-loader',
        options: {
          attrs: ['img:src', 'link:href', 'script:src'],
          interpolate: true,
        },
      },
    ],
  });

  config.module.rules.push({
    test: /\.css$/,
    use: [{ loader: '@skpm/extract-loader' }, { loader: 'css-loader' }],
  });
};
