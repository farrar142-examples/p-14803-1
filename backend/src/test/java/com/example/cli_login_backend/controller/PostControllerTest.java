package com.example.cli_login_backend.controller;

import com.example.cli_login_backend.entity.User;
import com.example.cli_login_backend.repository.UserRepository;
import com.example.cli_login_backend.service.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.json.JsonMapper;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@org.springframework.test.context.ActiveProfiles("test")
class PostControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JwtService jwtService;

    private String user1Token;
    private String user2Token;

    @BeforeEach
    void setUp() {
        User user1 = userRepository.findByKakaoId(1001L).orElseGet(() -> {
            User u = new User();
            u.setKakaoId(1001L);
            u.setNickname("테스터1");
            u.setEmail("tester1@test.com");
            return userRepository.save(u);
        });

        User user2 = userRepository.findByKakaoId(1002L).orElseGet(() -> {
            User u = new User();
            u.setKakaoId(1002L);
            u.setNickname("테스터2");
            u.setEmail("tester2@test.com");
            return userRepository.save(u);
        });

        user1Token = jwtService.generateAccessToken(user1.getId());
        user2Token = jwtService.generateAccessToken(user2.getId());
    }

    @Test
    void 인증없이_목록조회_성공() throws Exception {
        mockMvc.perform(get("/api/posts"))
                .andExpect(status().isOk());
    }

    @Test
    void 인증없이_단건조회_없는글_404() throws Exception {
        mockMvc.perform(get("/api/posts/99999"))
                .andExpect(status().isNotFound());
    }

    @Test
    void 인증없이_작성시_401() throws Exception {
        mockMvc.perform(post("/api/posts")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "제목", "content": "내용"}
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void 인증없이_수정시_401() throws Exception {
        mockMvc.perform(put("/api/posts/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "제목", "content": "내용"}
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void 인증없이_삭제시_401() throws Exception {
        mockMvc.perform(delete("/api/posts/1"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void 인증후_CRUD_전체_플로우() throws Exception {
        // 1. 작성
        MvcResult createResult = mockMvc.perform(post("/api/posts")
                        .header("Authorization", "Bearer " + user1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "테스트 제목", "content": "테스트 내용"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("테스트 제목"))
                .andExpect(jsonPath("$.content").value("테스트 내용"))
                .andExpect(jsonPath("$.id").exists())
                .andReturn();

        String responseBody = createResult.getResponse().getContentAsString();
        // extract id from JSON response
        Long postId = JsonMapper.builder().build()
                .readTree(responseBody).get("id").asLong();

        // 2. 단건 조회
        mockMvc.perform(get("/api/posts/" + postId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("테스트 제목"));

        // 3. 목록 조회
        mockMvc.perform(get("/api/posts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());

        // 4. 수정
        mockMvc.perform(put("/api/posts/" + postId)
                        .header("Authorization", "Bearer " + user1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "수정된 제목", "content": "수정된 내용"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("수정된 제목"))
                .andExpect(jsonPath("$.content").value("수정된 내용"));

        // 5. 삭제
        mockMvc.perform(delete("/api/posts/" + postId)
                        .header("Authorization", "Bearer " + user1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("deleted"));

        // 6. 삭제 후 조회 시 404
        mockMvc.perform(get("/api/posts/" + postId))
                .andExpect(status().isNotFound());
    }

    @Test
    void 다른_사용자의_글_수정시_403() throws Exception {
        // user1이 작성
        MvcResult createResult = mockMvc.perform(post("/api/posts")
                        .header("Authorization", "Bearer " + user1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "user1의 글", "content": "내용"}
                                """))
                .andExpect(status().isCreated())
                .andReturn();

        Long postId = JsonMapper.builder().build()
                .readTree(createResult.getResponse().getContentAsString()).get("id").asLong();

        // user2가 수정 시도
        mockMvc.perform(put("/api/posts/" + postId)
                        .header("Authorization", "Bearer " + user2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "해킹!", "content": "변경!"}
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void 다른_사용자의_글_삭제시_403() throws Exception {
        // user1이 작성
        MvcResult createResult = mockMvc.perform(post("/api/posts")
                        .header("Authorization", "Bearer " + user1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "user1의 글", "content": "내용"}
                                """))
                .andExpect(status().isCreated())
                .andReturn();

        Long postId = JsonMapper.builder().build()
                .readTree(createResult.getResponse().getContentAsString()).get("id").asLong();

        // user2가 삭제 시도
        mockMvc.perform(delete("/api/posts/" + postId)
                        .header("Authorization", "Bearer " + user2Token))
                .andExpect(status().isForbidden());
    }

    @Test
    void 제목_누락시_400() throws Exception {
        mockMvc.perform(post("/api/posts")
                        .header("Authorization", "Bearer " + user1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"content": "내용만"}
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void 내용_누락시_400() throws Exception {
        mockMvc.perform(post("/api/posts")
                        .header("Authorization", "Bearer " + user1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title": "제목만"}
                                """))
                .andExpect(status().isBadRequest());
    }
}
