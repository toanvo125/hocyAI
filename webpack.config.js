const path = require('path');

module.exports = (env, argv) => {
  const isDev = argv.mode !== 'production';
  return {
    entry: './src/index.jsx',
    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: 'bundle.js',
      publicPath: isDev ? '/' : '../dist/',
    },
    module: {
      rules: [
        {
          test: /\.(js|jsx)$/,
          exclude: /node_modules/,
          use: { loader: 'babel-loader' },
        },
        {
          test: /\.css$/,
          use: ['style-loader', 'css-loader'],
        },
      ],
    },
    resolve: {
      extensions: ['.js', '.jsx'],
    },
    devServer: {
      port: 3000,
      hot: true,
      static: {
        directory: path.join(__dirname, 'src'),
      },
      devMiddleware: {
        publicPath: '/',
      },
    },
    target: 'electron-renderer',
    devtool: isDev ? 'source-map' : false,
  };
};
