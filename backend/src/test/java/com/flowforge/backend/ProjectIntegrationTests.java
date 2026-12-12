package com.flowforge.backend;

import com.flowforge.backend.dto.request.RegisterRequest;
import com.flowforge.backend.service.AuthService;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class ProjectIntegrationTests {
    @Autowired MockMvc mvc;
    @Autowired AuthService auth;
    @Autowired ObjectMapper json;
    @Autowired jakarta.persistence.EntityManager entities;
    @Autowired org.springframework.jdbc.core.simple.JdbcClient jdbc;

    @Test
    void optInDemoIsIdempotentPrivateAndReturnsRealCardMetrics() throws Exception {
        String owner = authorize();
        String outsider = authorize();
        String id = resultId(mvc.perform(post("/api/workspaces/demo").header("Authorization", owner))
            .andExpect(status().isOk()).andExpect(jsonPath("$.demo").value(true)).andReturn());
        String base = "/api/workspaces/" + id;
        mvc.perform(post("/api/workspaces/demo").header("Authorization", owner))
            .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id));
        var response = mvc.perform(get(base + "/projects").header("Authorization", owner))
            .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(2)).andReturn();
        var cards = json.readTree(response.getResponse().getContentAsString()).get("cards");
        org.junit.jupiter.api.Assertions.assertEquals(2, cards.size());
        mvc.perform(get(base + "/summary").header("Authorization", owner))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totals.completedTasks").value(1));
        mvc.perform(get(base + "/projects").header("Authorization", outsider)).andExpect(status().isNotFound());
        mvc.perform(post(base + "/invitations").header("Authorization", owner)
            .contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"demo-invite@example.test\",\"role\":\"MEMBER\"}"))
            .andExpect(status().isForbidden());
    }

    @Test
    void managersCanManageProjectsAndOutsidersCannotReadThem() throws Exception {
        String owner = authorize();
        String outsider = authorize();
        var workspace = mvc.perform(post("/api/workspaces").header("Authorization", owner)
                .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Project integration\"}"))
            .andExpect(status().isCreated()).andReturn();
        String workspaceId = json.readTree(workspace.getResponse().getContentAsString()).get("id").asString();
        String path = "/api/workspaces/" + workspaceId + "/projects";
        String input = """
            {"name":"Release plan","description":"QA checklist","priority":"HIGH","status":"PLANNED"}
            """;
        var project = mvc.perform(post(path).header("Authorization", owner)
                .contentType(MediaType.APPLICATION_JSON).content(input))
            .andExpect(status().isCreated()).andReturn();
        String projectId = json.readTree(project.getResponse().getContentAsString()).get("id").asString();

        mvc.perform(get(path).param("q", "checklist").param("priority", "HIGH").header("Authorization", owner))
            .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(1));
        mvc.perform(get(path).param("q", "%").header("Authorization", owner))
            .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(0));
        mvc.perform(get(path + "/" + projectId).header("Authorization", outsider))
            .andExpect(status().isNotFound());
        mvc.perform(put(path + "/" + projectId).header("Authorization", owner)
                .contentType(MediaType.APPLICATION_JSON).content("""
                    {"name":"Updated plan","priority":"HIGH","status":"IN_PROGRESS","version":0}
                    """))
            .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
        mvc.perform(delete(path + "/" + projectId).param("version", "0").header("Authorization", owner))
            .andExpect(status().isConflict());
        mvc.perform(delete(path + "/" + projectId).param("version", "1").header("Authorization", owner))
            .andExpect(status().isNoContent());
        mvc.perform(get(path + "/" + projectId).header("Authorization", owner))
            .andExpect(status().isNotFound());
        org.junit.jupiter.api.Assertions.assertTrue(jdbc.sql("SELECT archived_at IS NOT NULL FROM projects WHERE id = ?")
            .param(UUID.fromString(projectId)).query(Boolean.class).single());
    }

    @Test
    void invitationsAndTaskChangesRespectMembershipAndBoardVersions() throws Exception {
        String owner = authorize();
        String email = UUID.randomUUID() + "@example.test";
        String member = authorize(email);
        String outsider = authorize();
        String workspace = resultId(mvc.perform(post("/api/workspaces").header("Authorization", owner)
            .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Board integration\"}"))
            .andExpect(status().isCreated()).andReturn());
        String base = "/api/workspaces/" + workspace;
        var invite = mvc.perform(post(base + "/invitations").header("Authorization", owner)
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(java.util.Map.of("email", email, "role", "MEMBER"))))
            .andExpect(status().isCreated()).andReturn();
        String code = json.readTree(invite.getResponse().getContentAsString()).get("code").asString();
        String acceptance = json.writeValueAsString(java.util.Map.of("code", code));
        mvc.perform(post("/api/invitations/accept").header("Authorization", outsider)
            .contentType(MediaType.APPLICATION_JSON).content(acceptance)).andExpect(status().isNotFound());
        mvc.perform(post("/api/invitations/accept").header("Authorization", member)
            .contentType(MediaType.APPLICATION_JSON).content(acceptance)).andExpect(status().isOk());
        mvc.perform(post(base + "/invitations").header("Authorization", owner)
            .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(java.util.Map.of("email", email, "role", "MEMBER"))))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.detail").value("This user is already a member"));
        mvc.perform(post("/api/invitations/accept").header("Authorization", member)
            .contentType(MediaType.APPLICATION_JSON).content(acceptance)).andExpect(status().isNotFound());

        String projectInput = """
            {"name":"Test board","priority":"MEDIUM","status":"IN_PROGRESS"}
            """;
        mvc.perform(post(base + "/projects").header("Authorization", member)
            .contentType(MediaType.APPLICATION_JSON).content(projectInput)).andExpect(status().isForbidden());
        String project = resultId(mvc.perform(post(base + "/projects").header("Authorization", owner)
            .contentType(MediaType.APPLICATION_JSON).content(projectInput)).andExpect(status().isCreated()).andReturn());
        String tasks = base + "/projects/" + project + "/tasks";
        String first = createTask(tasks, member, "First task", "TODO");
        String anchor = createTask(tasks, owner, "Already in review", "REVIEW");
        mvc.perform(get(tasks).header("Authorization", outsider)).andExpect(status().isNotFound());
        String move = json.writeValueAsString(java.util.Map.of("state", "REVIEW", "beforeId", anchor, "version", 0));
        mvc.perform(patch(tasks + "/" + first + "/position").header("Authorization", member)
            .contentType(MediaType.APPLICATION_JSON).content(move)).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
        mvc.perform(patch(tasks + "/" + first + "/position").header("Authorization", member)
            .contentType(MediaType.APPLICATION_JSON).content(move)).andExpect(status().isConflict());
        mvc.perform(get(tasks).header("Authorization", member))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(first)).andExpect(jsonPath("$[1].id").value(anchor));
        String item = resultId(mvc.perform(post(tasks + "/" + first + "/checklist").header("Authorization", member)
            .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"Run checks\"}"))
            .andExpect(status().isCreated()).andReturn());
        mvc.perform(patch(tasks + "/" + first + "/checklist/" + item).header("Authorization", member)
            .contentType(MediaType.APPLICATION_JSON).content("{\"completed\":true}")).andExpect(status().isNoContent());
        mvc.perform(post(tasks + "/" + first + "/comments").header("Authorization", owner)
            .contentType(MediaType.APPLICATION_JSON).content("{\"body\":\"Looks good\"}")).andExpect(status().isCreated());
        mvc.perform(get(tasks + "/" + first).header("Authorization", member)).andExpect(status().isOk())
            .andExpect(jsonPath("$.checklist[0].completed").value(true)).andExpect(jsonPath("$.comments[0].body").value("Looks good"))
            .andExpect(jsonPath("$.history[0].action").value("COMMENT_ADDED"));
        mvc.perform(get(base + "/summary").header("Authorization", member))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totals.projects").value(1))
            .andExpect(jsonPath("$.totals.activeTasks").value(2)).andExpect(jsonPath("$.daily.length()").value(7));
        mvc.perform(get(base + "/calendar").param("from", "2026-01-01").param("to", "2026-12-31").header("Authorization", member))
            .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/search").param("q", "test board").header("Authorization", member))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(project));
        mvc.perform(get("/api/search").param("q", "test board").header("Authorization", outsider))
            .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get(base + "/activity").param("notifications", "true").header("Authorization", member))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].read").value(false));
        mvc.perform(post(base + "/notifications/read").header("Authorization", member)).andExpect(status().isNoContent());
        mvc.perform(get(base + "/activity").param("notifications", "true").header("Authorization", member))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].read").value(true));

        String memberId = resultId(mvc.perform(get("/api/auth/me").header("Authorization", member))
            .andExpect(status().isOk()).andReturn());
        String collaborators = base + "/projects/" + project + "/collaborators";
        mvc.perform(put(collaborators + "/" + memberId).header("Authorization", member)
            .contentType(MediaType.APPLICATION_JSON).content("{\"active\":true}")).andExpect(status().isForbidden());
        mvc.perform(put(collaborators + "/" + memberId).header("Authorization", owner)
            .contentType(MediaType.APPLICATION_JSON).content("{\"active\":true}")).andExpect(status().isNoContent());
        mvc.perform(get(collaborators).header("Authorization", member)).andExpect(status().isOk())
            .andExpect(jsonPath("$[1].id").value(memberId));
        mvc.perform(patch(tasks + "/" + anchor + "/position").header("Authorization", member)
            .contentType(MediaType.APPLICATION_JSON).content("{\"state\":\"DONE\",\"version\":0}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.state").value("DONE"));
        mvc.perform(patch(base + "/members/" + memberId).header("Authorization", owner)
            .contentType(MediaType.APPLICATION_JSON).content("{\"role\":\"MEMBER\",\"active\":false}"))
            .andExpect(status().isNoContent());
        mvc.perform(get(tasks).header("Authorization", member)).andExpect(status().isNotFound());
    }

    @Test
    void logoutRevokesOneTokenAndPasswordChangeRevokesTheOthers() throws Exception {
        String email = UUID.randomUUID() + "@example.test";
        String first = authorize(email);
        String second = login(email, "Test-fixture-42");
        mvc.perform(post("/api/auth/logout").header("Authorization", first)).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/me").header("Authorization", first)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").header("Authorization", second)).andExpect(status().isOk());

        mvc.perform(patch("/api/account/profile").header("Authorization", second)
            .contentType(MediaType.APPLICATION_JSON).content("{\"fullName\":\"Updated Tester\"}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.fullName").value("Updated Tester"));
        mvc.perform(post("/api/account/password").header("Authorization", second)
            .contentType(MediaType.APPLICATION_JSON).content("""
                {"currentPassword":"Test-fixture-42","newPassword":"Next-fixture-43"}
                """)).andExpect(status().isNoContent());
        entities.clear();
        mvc.perform(get("/api/auth/me").header("Authorization", second)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").header("Authorization", login(email, "Next-fixture-43")))
            .andExpect(status().isOk()).andExpect(jsonPath("$.fullName").value("Updated Tester"));
    }

    @Test
    void loginRateLimitReturnsRetryAfterAndDoesNotBlockAnotherSource() throws Exception {
        String email = UUID.randomUUID() + "@example.test";
        var limit = new com.flowforge.backend.security.AuthRateLimit(jdbc, 100, 10, 1);
        var action = com.flowforge.backend.security.AuthRateLimit.Action.LOGIN;
        String source = UUID.randomUUID().toString();
        limit.check(action, source, email);
        var error = org.junit.jupiter.api.Assertions.assertThrows(org.springframework.web.server.ResponseStatusException.class,
            () -> limit.check(action, source, email.toUpperCase(java.util.Locale.ROOT)));
        org.junit.jupiter.api.Assertions.assertEquals(429, error.getStatusCode().value());
        org.junit.jupiter.api.Assertions.assertNotNull(error.getHeaders().getFirst("Retry-After"));
        limit.check(action, UUID.randomUUID().toString(), email);
    }

    private String login(String email, String password) throws Exception {
        var result = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
            .content(json.writeValueAsString(java.util.Map.of("email", email, "password", password))))
            .andExpect(status().isOk()).andReturn();
        return "Bearer " + json.readTree(result.getResponse().getContentAsString()).get("accessToken").asString();
    }

    private String createTask(String path, String token, String title, String state) throws Exception {
        return resultId(mvc.perform(post(path).header("Authorization", token).contentType(MediaType.APPLICATION_JSON)
            .content(json.writeValueAsString(java.util.Map.of("title", title, "state", state, "priority", "HIGH"))))
            .andExpect(status().isCreated()).andReturn());
    }

    private String resultId(org.springframework.test.web.servlet.MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsString()).get("id").asString();
    }

    private String authorize() {
        return authorize(UUID.randomUUID() + "@example.test");
    }

    private String authorize(String email) {
        return "Bearer " + auth.register(new RegisterRequest("Project tester", email, "Test-fixture-42")).accessToken();
    }
}
