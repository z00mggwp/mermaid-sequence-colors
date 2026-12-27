# Mermaid sequence colors

Click a participant, a message or a note in a [Mermaid](https://mermaid.js.org) sequence diagram, pick a colour, and save the picture as PNG or SVG.

**[Open the tool](https://z00mggwp.github.io/mermaid-sequence-colors/)**

![A sign-in diagram with coloured participants, a red error reply and a yellow note](docs/screenshot.png)

Styling parts of a sequence diagram has been [asked for since 2017](https://github.com/mermaid-js/mermaid/issues/523).

## The text stays Mermaid

Your choices are written into the diagram as comments:

```
sequenceDiagram
    A->>B: login
    %% color: red
    B-->>A: 401
%% color A blue
```

`%% color Alice blue` colours a participant. `%% color: red` colours the message or note on the next line, so it moves with that line when you edit.

Mermaid ignores comments, so the same text still renders on GitHub and elsewhere, without the colours. The colours show on this page and in the files you save from it.

Colours: red, orange, yellow, green, teal, blue, violet, grey.

## Good to know

- Sequence diagrams only.
- Put each message on its own line. With several statements on one line (`;`) only participants can be coloured.
- Mermaid 13.0.0 is included in `vendor/`, so nothing is loaded from the internet and your diagram is not sent anywhere.

## Run it locally

Clone the repository and open `index.html`. There is no build step. Tests run with `node --test` (Node 22 or newer).

## Licence

MIT, see [LICENSE](LICENSE). Mermaid is MIT, see [vendor/mermaid.LICENSE](vendor/mermaid.LICENSE). This project is not affiliated with Mermaid.
