/** Minimal Forge React mock: components render to plain objects. */
import React from 'react';

const component = (name: string) => (props: any) =>
  React.createElement(name, props, props.children);

export default {
  render: (element: unknown) => element,
};

export const Badge = component('Badge');
export const Box = component('Box');
export const Button = component('Button');
export const SectionMessage = component('SectionMessage');
export const Text = component('Text');
