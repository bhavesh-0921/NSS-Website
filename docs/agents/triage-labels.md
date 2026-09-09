# Triage Labels

Default label vocabulary (string equals the role name):

| Label | Meaning |
|---|---|
| `needs-triage` | Fresh issue, not yet assessed |
| `needs-info` | Waiting on details from the reporter |
| `ready-for-agent` | Specified well enough for implementation |
| `ready-for-human` | Needs a human (design sign-off, access, physical action) |
| `wontfix` | Explicitly out of scope |

Since the tracker is local markdown, encode the label on the first line of an issue file, e.g. `labels: needs-triage`.
