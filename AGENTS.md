## Image reading

### prompt

```python
LIMIT = 30
image_paths = [every image the task needs to read]

batches = chunk(image_paths, size=LIMIT)
assert flatten(batches) == image_paths
assert all(len(batch) <= LIMIT for batch in batches)

def read_in_fresh_subagent(batch_index, batch):
    subagent = subagent_new()
    text_only_report = subagent.read(batch)
    return {
        "batch_index": batch_index,
        "image_paths": batch,
        "report": text_only_report
    }

reports = parallel_map(read_in_fresh_subagent, enumerate(batches))

forbid main_agent.read(image_paths)
allow  main_agent.read(reports)
```

### cause

```log
400: {"message":"Too many images in request: 31 > 30","type":"invalid_request_error","param":null,"code":null}
```
