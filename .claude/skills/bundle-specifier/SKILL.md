---
name: bundle-specifier
description: profile bundle 写的是模块名，不是插件 id。`dsh.profile.bundles` 收的是包名。一个发布为 `@xqli02/filmcore` 的插件，如果在列表里写成 `filmcore`，就解析不到：dsh 进程往 stderr 打一行 `skipping profile bundle "filmcore"`，然后什么也没加载。插件看起来装好了，配置看起来也没问题，工具就是不存在。
---

`dsh.profile.bundles` 收的是包名。一个发布为 `@xqli02/filmcore` 的插件，如果在列表里写成 `filmcore`，就解析不到：dsh 进程往 stderr 打一行 `skipping profile bundle "filmcore"`，然后什么也没加载。插件看起来装好了，配置看起来也没问题，工具就是不存在。

这和 `declares no dsh.bundle` 是同一种失败形状：系统在你正在看的地方报告成功，在你不看的地方报告失败。

修法：写完整标识符，并用 `dsh --profile <name> --dump-config` 确认能搜到一个 `# == <标识符>` 段落。
