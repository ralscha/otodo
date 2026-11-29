package ch.rasc.otodo.dto;

import java.util.List;
import java.util.Set;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

public class TodoSyncRequest {

	private final List<Todo> inserted;

	private final List<Todo> updated;

	private final Set<Long> removed;

	private final Set<Long> gets;

	private final Set<String> removedClientKeys;

	public TodoSyncRequest(List<Todo> inserted, List<Todo> updated, Set<Long> removed, Set<Long> gets) {
		this(inserted, updated, removed, gets, null);
	}

	@JsonCreator
	public TodoSyncRequest(@JsonProperty("inserted") List<Todo> inserted, @JsonProperty("updated") List<Todo> updated,
			@JsonProperty("removed") Set<Long> removed, @JsonProperty("gets") Set<Long> gets,
			@JsonProperty("removedClientKeys") Set<String> removedClientKeys) {
		this.removedClientKeys = removedClientKeys != null ? Set.copyOf(removedClientKeys) : Set.of();
		this.inserted = inserted != null ? List.copyOf(inserted) : null;
		this.updated = updated != null ? List.copyOf(updated) : null;
		this.removed = removed != null ? Set.copyOf(removed) : null;
		this.gets = gets != null ? Set.copyOf(gets) : null;
	}

	public List<Todo> getInserted() {
		return this.inserted;
	}

	public List<Todo> getUpdated() {
		return this.updated;
	}

	public Set<Long> getRemoved() {
		return this.removed;
	}

	public Set<String> getRemovedClientKeys() {
		return this.removedClientKeys;
	}

	public Set<Long> getGets() {
		return this.gets;
	}

}
