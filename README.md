# OpenFormat

A tiny markup language with a single-file JavaScript transpiler that turns it into HTML.

## Usage

Browser:

```html
<script src="http://prankapple.is-a.dev/OpenFormat/openformat.js"></script>
<script>
  document.body.innerHTML = openformat("@1 Hello\n\\\\world\\\\");
</script>
```

Node:

```js
const openformat = require("http://prankapple.is-a.dev/OpenFormat/openformat.js");
console.log(openformat("@1 Hello"));
```

`openformat(source)` takes a string and returns an HTML string.

## Syntax

| Openformat | HTML | Notes |
|---|---|---|
| `@1 Hello` … `@6 Hello` | `<h1>` … `<h6>` | Must start the line |
| `\\Hello\\` | `<strong>` | Bold |
| `\Hello\` | `<em>` | Italic |
| `--` | `<hr>` | On its own line |
| `+item` | `<ul><li>` | One item per line |
| `1: item` | `<ol><li>` | Any number works |
| `(title)>https://...` | `<a href>` | Link |
| `*(alt)>https://...` | `<img>` | Image |
| `(*(alt)>img)>link` | `<a><img></a>` | Clickable image |
| `[ a ] [ b ]` | `<table>` | See below |
| `>lang {` … `} >` | `<pre><code>` | Code block |

### Headings

```
@1 Big title
@2 Smaller title
@6 Smallest title
```

### Bold and italic

```
This is \\bold\\ and this is \italic\.
```

Both need a closing marker.

### Lists

```
+ Apples
+ Oranges

1: First
2: Second
```

### Links and images

```
Visit (my site)>https://example.com today.

*(Sunset)>https://example.com/sunset.jpg

(*(Sunset)>https://example.com/sunset.jpg)>https://example.com/gallery
```

Only `http://` and `https://` URLs are accepted. A trailing `.` `,` `!` etc. is not part of the URL.

### Tables

Each row is a set of `[ ]` cells. A row made only of `[ - ]` cells separates the header from the body.

```
[ Name ] [ Role ]
[ - ] [ - ]
[ Ada ] [ Engineer ]
[ Linus ] [ Maintainer ]
```

Without a `[ - ]` row, every row is a plain body row. Cells can contain bold, italic, links and images, but not a `]`.

### Code blocks

```
>python {
print("hello")
} >
```

The language becomes `class="language-python"` for syntax highlighters. Contents are HTML-escaped and never parsed as Openformat. It can also be written on one line: `>js { alert(1) } >`.

### Paragraphs

Consecutive plain lines form one paragraph, joined with `<br>`. A blank line starts a new paragraph.

## Safety

All text is HTML-escaped, and only `http(s)` URLs become links or images, so Openformat source can't inject scripts.

## License

Do whatever you like with it.
