import React from 'react';
import {createElement} from 'react';
import parse, {attributesToProps, domToReact} from 'html-react-parser';
import {useApp} from '../lib/context';

// Existing editorial markup is retained as content, never executed as code.
// Only the published menu's known actions can become React event handlers.
const routes = {
  "show('home')": 'home', "show('steps')": 'steps', "show('dua')": 'dua',
  "phasePage('checklist')": 'checklist', "phase2Page('faq')": 'faq',
  "phase2Page('miqat')": 'miqat', "phase2Page('ilm')": 'ilm',
  "phase3Page('language')": 'language', 'smArticlesPage()': 'articles',
};
export default function Html({html}) {
  const app = useApp();
  const options = {
    transform(reactNode) {return typeof reactNode === 'string' ? app.t(reactNode) : reactNode;},
    replace(node) {
      if (!node.name) return;
      if (['script', 'style', 'iframe', 'object', 'embed', 'link', 'meta', 'base', 'form'].includes(node.name)) return <></>;
      const original = node.attribs || {};
      const attributes = Object.fromEntries(Object.entries(original).filter(([name]) => !/^on/i.test(name) && name !== 'srcdoc'));
      for (const name of ['href', 'src', 'xlink:href']) {
        if (attributes[name] && !/^(https?:|mailto:|tel:|#|\.?\.?\/|[^:/]+$)/i.test(attributes[name].trim())) delete attributes[name];
      }
      const props = attributesToProps(attributes);
      // React style objects do not support !important in a value. Preserve the
      // original presentation's explicit priorities using the DOM style API.
      const priorityStyles = Object.entries(props.style || {}).filter(([, value]) => typeof value === 'string' && /!important\s*$/i.test(value));
      if (priorityStyles.length) {
        props.style = {...props.style};
        for (const [name] of priorityStyles) delete props.style[name];
        props.ref = element => {
          if (!element) return;
          for (const [name, value] of priorityStyles) {
            const property = name.startsWith('--') ? name : name.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
            element.style.setProperty(property, value.replace(/!important\s*$/i, '').trim(), 'important');
          }
        };
      }
      if (props.target === '_blank') props.rel = 'noopener noreferrer';
      for (const name of ['aria-label', 'title', 'placeholder']) if (props[name]) props[name] = app.t(props[name]);
      const action = original.onclick?.replace(/;return false$/, '').trim();
      if (routes[action]) props.onClick = event => {event.preventDefault(); app.navigate(routes[action]);};
      else if (action === 'smOpenHeroSearch()') props.onClick = () => app.setSearchOpen(true);
      else if (action === 'smToggleDisplaySettings()') props.onClick = () => app.setSettingsOpen(value => !value);
      else if (action?.includes("sm-tablet-nav-open")) props.onClick = () => app.setMenuOpen(value => !value);
      if (props.id?.startsWith('nav-')) {
        const nav = app.route === 'step' || ['faq', 'miqat', 'ilm', 'ilm-detail', 'checklist', 'language'].includes(app.route) ? 'steps' : app.route === 'article' ? 'articles' : app.route;
        props.className = props.id === 'nav-' + nav ? 'active' : '';
      }
      if (props.id === 'display-settings') props.hidden = !app.settingsOpen;
      if (props.id === 'settings-trigger') props['aria-expanded'] = app.settingsOpen;
      if (props.className === 'sm-tablet-menu-toggle') props['aria-expanded'] = app.menuOpen;
      if (props.id === 'smaller') props.onClick = () => app.changeFont(-0.1);
      if (props.id === 'bigger') props.onClick = () => app.changeFont(0.1);
      if (props.id === 'reset-font') props.onClick = () => app.changeFont(0, true);
      if (props.id === 'theme') props.onClick = () => app.setDark(value => !value);
      return createElement(node.name, props, node.children?.length ? domToReact(node.children, options) : undefined);
    },
  };
  return parse(html || '', options);
}
