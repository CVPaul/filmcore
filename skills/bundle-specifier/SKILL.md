---
slug: bundle-specifier
title: A profile bundle is named by its module specifier
status: active
applies: [profile]
fired: 0
confirmed: 0
---

`dsh.profile.bundles` takes package names. A plugin published as `@xqli02/filmcore` and
listed as `filmcore` cannot be resolved: the dsh process prints
`skipping profile bundle "filmcore"` to stderr and loads nothing. The plugin looks
installed, the config looks right, and the tools never exist.

This is the same shape of failure as `declares no dsh.bundle`: the system reports success
in the place you are looking and failure somewhere you are not.

Fix: list the exact specifier, and confirm with `dsh --profile <name> --dump-config`
showing a `# == <specifier>` section.
