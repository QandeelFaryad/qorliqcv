// Build safe React elements from editor formatting. Never insert raw user HTML.
export function formattedNodes(parent, asDom = false) {
  return Array.from(parent.childNodes, (node, key) => {
    if (node.nodeType === 3) return node.textContent;
    if (node.nodeType !== 1) return null;
    const children = formattedNodes(node, asDom);
    const tag = node.localName;
    const link = tag === "a" && /^https?:$/.test(node.protocol);
    const Tag = link ? "a" : ["br","b","i","strong","em","u","strike","s","ul","ol","li","p","div"].includes(tag) ? tag : "span";
    if (asDom) {
      const element = document.createElement(Tag);
      if (link) Object.assign(element, { href:node.href, target:"_blank", rel:"noopener noreferrer" });
      element.append(...children.filter(child => child !== null));
      return element;
    }
    if (tag === "br") return <br key={key}/>;
    if (link) {
      return <a key={key} href={node.href} target="_blank" rel="noopener noreferrer">{children}</a>;
    }
    return <Tag key={key}>{children}</Tag>;
  });
}
