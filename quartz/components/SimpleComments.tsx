import type {
  QuartzComponent,
  QuartzComponentConstructor,
  QuartzComponentProps,
} from "@quartz-community/types"

interface Options {
  /** URL of your deployed Cloudflare Worker, e.g. https://quartz-comments.yourname.workers.dev */
  apiUrl: string
  title?: string
}

export default ((opts: Options) => {
  const SimpleComments: QuartzComponent = ({ fileData, displayClass }: QuartzComponentProps) => {
    // Opt out of comments on a note with `comments: false` in its frontmatter
    const fm = fileData.frontmatter as Record<string, unknown> | undefined
    if (fm?.comments === false) return null
    return (
      <div
        id="simple-comments"
        class={displayClass}
        data-api={opts.apiUrl}
        data-slug={fileData.slug as string}
        data-title={opts.title ?? "Publick Correspondence"}
      ></div>
    )
  }

  SimpleComments.css = `
#simple-comments { margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--lightgray); }
#simple-comments h3 { margin: 0 0 1rem; }
#simple-comments { margin-top: 2rem; }
#simple-comments .sc-comment { padding: 0.75rem 0; border-bottom: 1px solid var(--lightgray); }
#simple-comments .sc-meta { font-size: 0.85rem; color: var(--gray); margin-bottom: 0.25rem; }
#simple-comments .sc-meta strong { color: var(--darkgray); }
#simple-comments .sc-body { white-space: pre-wrap; overflow-wrap: anywhere; color: var(--darkgray); }
#simple-comments .sc-empty, #simple-comments .sc-status { color: var(--gray); font-size: 0.9rem; }
#simple-comments .sc-status.sc-error { color: #d33; }
#simple-comments form { display: flex; flex-direction: column; gap: 0.5rem; margin-top: 1.25rem; }
#simple-comments input[type="text"], #simple-comments textarea {
  font: inherit; padding: 0.5rem 0.6rem; border-radius: 6px;
  border: 1px solid var(--lightgray); background: var(--light); color: var(--darkgray);
}
#simple-comments textarea { min-height: 5.5rem; resize: vertical; }
#simple-comments input:focus, #simple-comments textarea:focus { outline: none; border-color: var(--secondary); }
#simple-comments input::placeholder, #simple-comments textarea::placeholder { color: var(--gray); opacity: 1; }
#simple-comments button {
  align-self: flex-start; font: inherit; cursor: pointer; padding: 0.45rem 1rem;
  border-radius: 6px; border: 1px solid var(--secondary); background: var(--secondary); color: var(--light);
}
#simple-comments button:disabled { opacity: 0.6; cursor: default; }
#simple-comments .sc-hp { position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden; }
`

  SimpleComments.afterDOMLoaded = `
function scEl(tag, cls, text) {
  var e = document.createElement(tag)
  if (cls) e.className = cls
  if (text != null) e.textContent = text
  return e
}

function scFormatDate(ts) {
  try {
    return new Date(ts * 1000).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
  } catch (e) {
    return new Date(ts * 1000).toLocaleString()
  }
}

function scRenderComment(c) {
  var wrap = scEl("div", "sc-comment")
  var meta = scEl("div", "sc-meta")
  meta.appendChild(scEl("strong", null, c.name))
  meta.appendChild(document.createTextNode(" · " + scFormatDate(c.created_at)))
  wrap.appendChild(meta)
  wrap.appendChild(scEl("div", "sc-body", c.body))
  return wrap
}

async function scInit() {
  var root = document.getElementById("simple-comments")
  if (!root) return
  var slug = root.dataset.slug
  if (root.dataset.ready === slug && root.childElementCount > 0) return
  root.dataset.ready = slug
  root.textContent = ""

  var api = (root.dataset.api || "").replace(/\\/$/, "")
  var heading = scEl("h3", null, root.dataset.title || "Publick Correspondence")
  var list = scEl("div", "sc-list")
  var status = scEl("div", "sc-status", "Receiving remonstrances...")
  root.appendChild(heading)
  root.appendChild(list)
  root.appendChild(status)

  var count = 0
  function updateHeading() {
    heading.textContent = (root.dataset.title || "Remarks") + (count ? " (" + count + ")" : "")
  }

  try {
    var res = await fetch(api + "/comments?page=" + encodeURIComponent(slug))
    var data = await res.json()
    if (!res.ok) throw new Error(data.error || "Failed to load")
    count = data.comments.length
    data.comments.forEach(function (c) { list.appendChild(scRenderComment(c)) })
    status.textContent = count ? "" : "No Gentleman or Lady hath yet deigned to honour us with their Reflections upon this Matter. Be the first to take up the Quill."
    status.className = count ? "sc-status" : "sc-status sc-empty"
    updateHeading()
  } catch (e) {
    status.textContent = "Our deliveryman has been eaten by his horse."
    status.className = "sc-status sc-error"
  }

  var form = document.createElement("form")
  var name = document.createElement("input")
  name.type = "text"; name.placeholder = "Name thyself"; name.maxLength = 50
  try { name.value = localStorage.getItem("sc-name") || "" } catch (e) {}

  var body = document.createElement("textarea")
  body.placeholder = "Pray share your thoughts with civility and candour..."; body.maxLength = 2000; body.required = true

  var hpWrap = scEl("div", "sc-hp")
  hpWrap.setAttribute("aria-hidden", "true")
  var hp = document.createElement("input")
  hp.type = "text"; hp.name = "website"; hp.tabIndex = -1; hp.autocomplete = "off"
  hpWrap.appendChild(hp)

  var btn = scEl("button", null, "Publish and Be Damned")
  btn.type = "submit"
  var msg = scEl("div", "sc-status")

  form.appendChild(name); form.appendChild(body); form.appendChild(hpWrap)
  form.appendChild(btn); form.appendChild(msg)
  root.appendChild(form)

  form.addEventListener("submit", async function (ev) {
    ev.preventDefault()
    btn.disabled = true
    msg.className = "sc-status"
    msg.textContent = "Posting..."
    try {
      var r = await fetch(api + "/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page: slug, name: name.value, body: body.value, website: hp.value }),
      })
      var d = await r.json()
      if (!r.ok) throw new Error(d.error || "Your right to speech has been rejected by the Revolutionary Vanguard.")
      if (d.comment) {
        list.appendChild(scRenderComment(d.comment))
        count += 1
        updateHeading()
        status.textContent = ""
      }
      try { localStorage.setItem("sc-name", name.value) } catch (e) {}
      body.value = ""
      msg.textContent = ""
    } catch (e) {
      msg.className = "sc-status sc-error"
      msg.textContent = e.message || "Your right to speech has been rejected by the Revolutionary Vanguard."
    }
    btn.disabled = false
  })
}

document.addEventListener("nav", scInit)
scInit()
`

  return SimpleComments
}) satisfies QuartzComponentConstructor<Options>
