package ch.rasc.otodo.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonInclude.Include;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonInclude(Include.NON_NULL)
public class Todo {

	private final long id;

	private final long ts;

	private final String subject;

	private final String description;

	private final Long completedAt;

	private final String clientKey;

	public Todo(long id, long ts, String subject, String description) {
		this(id, ts, subject, description, null, null);
	}

	public Long getCompletedAt() {
		return this.completedAt;
	}

	public String getClientKey() {
		return this.clientKey;
	}

	@JsonCreator
	public Todo(@JsonProperty("id") long id, @JsonProperty("ts") long ts, @JsonProperty("subject") String subject,
			@JsonProperty("description") String description, @JsonProperty("completedAt") Long completedAt,
			@JsonProperty("clientKey") String clientKey) {
		this.completedAt = completedAt;
		this.clientKey = clientKey;
		this.id = id;
		this.ts = ts;
		this.subject = subject;
		this.description = description;
	}

	public long getId() {
		return this.id;
	}

	public long getTs() {
		return this.ts;
	}

	public String getSubject() {
		return this.subject;
	}

	public String getDescription() {
		return this.description;
	}

	@Override
	public String toString() {
		return "TodoDto [id=" + this.id + ", ts=" + this.ts + ", subject=" + this.subject + ", description="
				+ this.description + "]";
	}

}
