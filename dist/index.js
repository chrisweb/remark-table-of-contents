import { htmlEscape } from "escape-goat";
import { SKIP, visit } from "unist-util-visit";
import Slugger from "github-slugger";
const nodesWithoutText = /* @__PURE__ */ new Set(["html", "mdxFlowExpression", "mdxTextExpression"]);
const getText = (node, footnotes) => {
  if (node.type === "footnoteReference") {
    return String(footnotes.indexOf(node.identifier) + 1);
  }
  if ("children" in node) {
    return node.children.map((child) => getText(child, footnotes)).join("");
  }
  return "value" in node && !nodesWithoutText.has(node.type) ? node.value : "";
};
const getHeadingId = (heading) => {
  const id = heading.data?.hProperties?.id;
  return typeof id === "string" && id !== "" ? id : void 0;
};
const findHeadings = (tree, options) => {
  const footnotes = [];
  visit(tree, "footnoteReference", (node) => {
    if (!footnotes.includes(node.identifier)) {
      footnotes.push(node.identifier);
    }
  });
  const headings = [];
  const slugger = new Slugger();
  visit(tree, "heading", (node) => {
    const id = getHeadingId(node) ?? slugger.slug(getText(node, footnotes));
    if (node.depth >= options.minDepth && node.depth <= options.maxDepth) {
      headings.push({
        depth: node.depth,
        children: node.children,
        id
      });
    }
  });
  return headings;
};
const createLinkContent = (nodes) => {
  return nodes.flatMap((node) => {
    if (node.type === "footnoteReference") {
      return [];
    }
    if (node.type === "link" || node.type === "linkReference") {
      return createLinkContent(node.children);
    }
    const copy = structuredClone(node);
    delete copy.position;
    if ("children" in copy) {
      copy.children = createLinkContent(copy.children);
    }
    return [copy];
  });
};
const createList = (headings, level, options) => {
  const list = {
    type: "list",
    ordered: options.isListOrdered,
    spread: false,
    children: []
  };
  let lowerHeadings = [];
  const addLowerHeadings = () => {
    if (lowerHeadings.length === 0) {
      return;
    }
    let item = list.children.at(-1);
    if (item === void 0) {
      item = {
        type: "listItem",
        spread: false,
        children: []
      };
      list.children.push(item);
    }
    item.children.push(createList(lowerHeadings, level + 1, options));
    lowerHeadings = [];
  };
  for (const heading of headings) {
    if (heading.depth > level) {
      lowerHeadings.push(heading);
      continue;
    }
    addLowerHeadings();
    list.children.push({
      type: "listItem",
      spread: false,
      children: [{
        type: "paragraph",
        children: [{
          type: "link",
          title: null,
          url: "#" + heading.id,
          children: createLinkContent(heading.children)
        }]
      }]
    });
  }
  addLowerHeadings();
  return list;
};
const createAttributes = (attributes) => {
  return Object.entries(attributes).flatMap(([name, value]) => {
    if (value === false || value === null || value === void 0) {
      return [];
    }
    return [{
      name,
      value: typeof value === "object" ? value.join(" ") : String(value)
    }];
  });
};
const createJsxElement = (name, attributes, child) => {
  return {
    type: "mdxJsxFlowElement",
    name,
    children: [child],
    attributes: createAttributes(attributes).map((attribute) => {
      return {
        type: "mdxJsxAttribute",
        name: attribute.name === "class" ? "className" : attribute.name,
        value: attribute.value
      };
    })
  };
};
const createHtmlTag = (name, attributes) => {
  const htmlAttributes = createAttributes(attributes).map((attribute) => {
    return ` ${htmlEscape(attribute.name)}="${htmlEscape(attribute.value)}"`;
  });
  return `<${name}${htmlAttributes.join("")}>`;
};
const createToc = (list, options) => {
  if (options.mdx) {
    let toc2 = list;
    if (options.hasNav) {
      toc2 = createJsxElement("nav", options.navAttributes, toc2);
    }
    if (options.hasContainer) {
      toc2 = createJsxElement(options.containerTagName, options.containerAttributes, toc2);
    }
    return [toc2];
  }
  const toc = [list];
  if (options.hasNav) {
    toc.unshift({ type: "html", value: createHtmlTag("nav", options.navAttributes) });
    toc.push({ type: "html", value: "</nav>" });
  }
  if (options.hasContainer) {
    toc.unshift({ type: "html", value: createHtmlTag(options.containerTagName, options.containerAttributes) });
    toc.push({ type: "html", value: `</${options.containerTagName}>` });
  }
  return toc;
};
const isPlaceholder = (paragraph, placeholder) => {
  const [content, ...otherContent] = paragraph.children;
  return content?.type === "text" && content.value === placeholder && otherContent.length === 0;
};
const remarkTableOfContents = (options) => {
  const internalOptions = {
    mdx: options?.mdx ?? true,
    containerTagName: options?.containerTagName ?? "aside",
    hasContainer: options?.hasContainer ?? true,
    containerAttributes: options?.containerAttributes ?? {},
    hasNav: options?.hasNav ?? true,
    navAttributes: options?.navAttributes ?? {},
    placeholder: options?.placeholder ?? "%toc%",
    minDepth: options?.minDepth ?? 1,
    maxDepth: options?.maxDepth ?? 6,
    isListOrdered: options?.isListOrdered ?? false
  };
  return (tree) => {
    const headings = findHeadings(tree, internalOptions);
    visit(tree, "paragraph", (node, index, parent) => {
      if (index === void 0 || parent === void 0 || !isPlaceholder(node, internalOptions.placeholder)) {
        return;
      }
      let toc = [];
      if (headings.length > 0) {
        const firstLevel = Math.min(...headings.map((heading) => heading.depth));
        toc = createToc(createList(headings, firstLevel, internalOptions), internalOptions);
      }
      const siblings = parent.children;
      siblings.splice(index, 1, ...toc);
      return [SKIP, index + toc.length];
    });
  };
};
var index_default = remarkTableOfContents;
export {
  index_default as default,
  remarkTableOfContents
};
