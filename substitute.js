// BIG credits to firefox mdn, this is first time I made a project in javascript and I would feel lost without the docs.
// just had to modify and add few stuff to an existing extension
// https://github.com/mdn/webextensions-examples/blob/main/emoji-substitution/manifest.json

// meowify a string :3
function meow(str) {
  if(str == null) return;
  const proper = /[A-Z][a-z]+/g;  // start with an uppercase followed by bunch of lowercase
  const upper = /[A-Z]+/g;        // all uppercase
  const other = /[a-z]+/g;        // including lowercase.
  // upper also matches "M" in "Meow" so I convert proper to an intermediate and then convert that intermediate last.
  str = str.replaceAll(proper, "`<$0$>`"); 
  // in C++ you can declare an integer by "int foo<$0$>;" if you hate equals sign that much.
  // This is due to two reasons. First is that C++ wanted an alternative "equals" that's more consistent for OOP
  // So you can declare objects as "struct Foo goo{bar, baz};"
  // Second is that C95 added "iso646.h" to standard. Which let you replace "{}" with "<$$>" 
  // (first one is not ASCII and not all computers could just use that) 
  str = str.replaceAll(upper, "MEOW");
  str = str.replaceAll(other, "meow");
  str = str.replaceAll("`<$0$>`", "Meow");
  return str;
}

// make an observer that meows everything under a node if it gets modified.
function llmObserver(llmNode) {
  return new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if(mutation.addedNodes) 
        meowify(llmNode);
    })
  });
}

// recursively call meow on everything you can basically
function meowify(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    if (node.parentNode &&
        node.parentNode.nodeName === 'TEXTAREA') {
      return null;
    }
    node.textContent = meow(node.textContent);
  }
  else {
    for (let i = 0; i < node.childNodes.length; i++) {
      meowify(node.childNodes[i]);
    }    
  }
  return null;
}

// find the node llm thing is hiding at.
function findNodeLLM (node) {
  // It is going to be a node under few childs under "text" type.
  if (node.nodeType === Node.TEXT_NODE) {
    // This node only contains text.
    // @see https://developer.mozilla.org/en-US/docs/Web/API/Node/nodeType.

    // Skip textarea nodes due to the potential for accidental submission
    // of substituted emoji where none was intended.
    if (node.parentNode &&
        node.parentNode.nodeName === 'TEXTAREA') {
      return null;
    }

    // skip if not the AI overview place.
    let temp = node.parentNode;
    for(let i = 0; i < 5 && temp; i++) temp = temp.parentNode;
    for(let i = 0; i < 3 && temp; i++) temp = temp.firstChild;
    if(temp && !temp.textContent.includes("Search Assist")) return;
    
    // I have faith in short circuiting.
    if(!node || !node.parentNode || !node.parentNode.parentNode) {
      return null;
    }

    // I noticed the llm search assist thing always has a far sibling with "p." This is how I find it.
    var p = node.parentNode.parentNode;
    if(p.nodeName === "P") {
      for(var i = 0; i < 4 && p.parentNode; i++) {
        p = p.parentNode;
      }
      return p;
    }
  }
  else {
    // This node contains more than just text, call findNodeLLM() on each
    // of its children.
    for (let i = 0; i < node.childNodes.length; i++) {
      return findNodeLLM(node.childNodes[i]);
    }    
  }
  return null;
}

// Start the recursion from the body tag.
findNodeLLM(document.body);

// Now monitor the DOM for additions and substitute emoji into new nodes.
// @see https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver.
const observer = new MutationObserver((mutations) => {
  mutations.forEach((mutation) => {
    if (mutation.addedNodes && mutation.addedNodes.length > 0) {
      // This DOM change was new nodes being added. Run our substitution
      // algorithm on each newly added node.
      for (let i = 0; i < mutation.addedNodes.length; i++) {
        // find out where the hell this search assist box thing is
        const newNode = mutation.addedNodes[i];
        let res = findNodeLLM(newNode);
        if(res == null) continue;
        // start monitoring that box specficially instead.
        meowify(res);
        var llmobserver = llmObserver(res); 
        llmobserver.observe(res, {childList: true, subtree: true});
        observer.disconnect();
      }
    }
  });
});
observer.observe(document.body, {
  childList: true,
  subtree: true
});

