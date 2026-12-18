const React = require("react");
const { View } = require("react-native");

// Provide a very small KeyboardAvoidingView replacement used in tests
function KeyboardAvoidingView(props) {
  return React.createElement(View, props);
}

exports.KeyboardAvoidingView = KeyboardAvoidingView;

module.exports = exports;
